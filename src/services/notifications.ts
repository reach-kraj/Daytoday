import * as Notifications from 'expo-notifications';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Battery from 'expo-battery';
import { Platform, Linking } from 'react-native';

export async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'Default',
            importance: Notifications.AndroidImportance.DEFAULT,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });

        await Notifications.setNotificationChannelAsync('alarms', {
            name: 'Alarms',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 500, 200, 500],
            lightColor: '#FF231F7C',
            sound: 'default', // Explicitly set sound
            lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
            bypassDnd: true,
        });

        await Notifications.setNotificationChannelAsync('reminders_high', {
            name: 'Reminders',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
            lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
            bypassDnd: true,
        });

        await Notifications.setNotificationChannelAsync('end_of_day', {
            name: 'End of Day Summary',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        return;
    }
}

export async function scheduleEndOfDayNotification(hour: number, minute: number, pendingCount: number, topTasks: string[]) {
    // This function seems to be for a specific "daily summary" with content. 
    // We are moving towards a generic recurring trigger that opens the app/card.
    // Keeping this for reference or if we want to update the content daily (which requires background fetch).
    // For now, let's add a simple recurring scheduler.
}

export async function scheduleRecurringEndOfDayNotification(hour: number, minute: number) {
    await cancelEndOfDayNotifications();

    await Notifications.scheduleNotificationAsync({
        content: {
            title: "End of Day Review",
            body: "You have pending tasks! Tap to review.",
            categoryIdentifier: 'END_OF_DAY_CATEGORY',
            sound: true,
            priority: Notifications.AndroidNotificationPriority.HIGH,
            data: { type: 'END_OF_DAY' },
        } as any,
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            hour: hour,
            minute: minute,
            repeats: true,
        },
    });
}

export async function cancelEndOfDayNotifications() {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
        // Check for our specific title OR data type
        if (notification.content.title === 'End of Day Review' || notification.content.data?.type === 'END_OF_DAY') {
            await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        }
    }
}

export async function sendImmediateNotification(title: string, body: string) {
    await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
        },
        trigger: null,
    });
}
export async function scheduleTaskNotification(
    taskId: string,
    title: string,
    date: string | Date,
    time: { hour: number; minute: number },
    notificationType: 'notification' | 'alarm' = 'notification'
) {
    // Manually parse the date string (YYYY-MM-DD) to ensure it's treated as local time
    // This avoids timezone issues where "2023-10-27" might be interpreted as UTC and become "2023-10-26 19:00" in EST.
    let triggerDate: Date;

    if (typeof date === 'string') {
        const [year, month, day] = date.split('-').map(Number);
        triggerDate = new Date(year, month - 1, day, time.hour, time.minute, 0);
    } else {
        triggerDate = new Date(date);
        triggerDate.setHours(time.hour);
        triggerDate.setMinutes(time.minute);
        triggerDate.setSeconds(0);
    }

    if (triggerDate <= new Date()) return;

    if (Platform.OS === 'android' && notificationType === 'alarm') {
        await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', {
            extra: {
                'android.intent.extra.alarm.HOUR': time.hour,
                'android.intent.extra.alarm.MINUTES': time.minute,
                'android.intent.extra.alarm.MESSAGE': title,
                'android.intent.extra.alarm.SKIP_UI': true,
            },
        });
    } else {
        const channelId = notificationType === 'alarm' ? 'alarms' : 'reminders_high';
        const priority = Notifications.AndroidNotificationPriority.MAX;

        const formattedTime = new Date(triggerDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        await Notifications.scheduleNotificationAsync({
            content: {
                title: "Task Reminder",
                body: title,
                data: {
                    taskId,
                    taskTitle: title,
                    taskTime: formattedTime,
                },
                sound: true,
                priority,
                channelId,
            } as any,
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: triggerDate,
            },
        });
    }
}

export async function cancelTaskNotification(taskId: string) {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notification of scheduled) {
        if (notification.content.data?.taskId === taskId) {
            await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        }
    }
}

export async function checkPermissionsStatus() {
    // 1. Check Notifications
    const { status: notificationStatus } = await Notifications.getPermissionsAsync();
    
    // 2. Check Battery Optimization (Android only)
    let batteryStatus = true; // Default to "good" (not optimized/restricted) for iOS
    if (Platform.OS === 'android') {
        const isOptimized = await Battery.isBatteryOptimizationEnabledAsync();
        // If optimization is enabled, it means we are RESTRICTED. 
        // We want it to be DISABLED (false) for "unrestricted" usage.
        batteryStatus = !isOptimized;
    }

    return {
        notifications: notificationStatus === 'granted',
        battery: batteryStatus
    };
}

export async function requestBatteryOptimizationDisable() {
    if (Platform.OS === 'android') {
        // Direct users to the battery optimization settings
        // Unfortunately, we can't directly pop the "allow" dialog for a specific app 
        // reliably across all vendors without complex intent handling. 
        // The most reliable standard intent is ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS 
        // which takes them to the list where they have to find the app.
        
        // However, a better UX (if allowed) is ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS 
        // which DOES show a prompt, but requires the REQUEST_IGNORE_BATTERY_OPTIMIZATIONS permission 
        // in manifest, which Google Play frowns upon unless core functionality.
        // Given this is a productivity/alarm app, it might be justified.
        
        // For now, let's try the settings screen which is safer for store policy, 
        // or the specific app details if possible.
        
        // Option A: Open generic settings
        await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
        
        // Option B: App Details (often easier for user to find "Battery" in menu)
        // Linking.openSettings(); 
    }
}
