import React, { useEffect, useState, useCallback } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Platform, AppState, AppStateStatus } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, shadows } from '../theme';
import * as Notifications from 'expo-notifications';
import { checkPermissionsStatus, requestBatteryOptimizationDisable } from '../services/notifications';

interface PermissionsModalProps {
    visible: boolean;
    onComplete: () => void;
}

export const PermissionsModal: React.FC<PermissionsModalProps> = ({ visible, onComplete }) => {
    const [status, setStatus] = useState({
        notifications: false,
        battery: false,
    });
    const [checking, setChecking] = useState(false);

    const checkStatus = useCallback(async () => {
        setChecking(true);
        try {
            const result = await checkPermissionsStatus();
            setStatus(result);
            
            // Auto-complete if all good? 
            // Maybe better to let user manually click "Continue" for confirmation unless it's initial load check.
        } finally {
            setChecking(false);
        }
    }, []);

    // Check on mount
    useEffect(() => {
        if (visible) {
            checkStatus();
        }
    }, [visible, checkStatus]);

    // Re-check when app comes to foreground (after user returns from settings)
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active' && visible) {
                checkStatus();
            }
        });

        return () => {
            subscription.remove();
        };
    }, [visible, checkStatus]);

    const handleRequestNotifications = async () => {
        await Notifications.requestPermissionsAsync();
        await checkStatus();
    };

    const handleBatteryOptimization = async () => {
        if (Platform.OS === 'android') {
            await requestBatteryOptimizationDisable();
            // We rely on AppState listener to re-check when they return
        }
    };

    const isAllGranted = status.notifications && status.battery;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
        >
            <View style={styles.container}>
                <View style={styles.content}>
                    <Text style={styles.title}>Permissions Required</Text>
                    <Text style={styles.subtitle}>
                        To ensure DayToday works correctly, we need a few permissions set up.
                    </Text>

                    <View style={styles.section}>
                        <View style={styles.headerRow}>
                            <Ionicons 
                                name="notifications" 
                                size={24} 
                                color={status.notifications ? colors.success : colors.primary} 
                            />
                            <Text style={styles.sectionTitle}>Notifications</Text>
                            {status.notifications && (
                                <Ionicons name="checkmark-circle" size={24} color={colors.success} style={styles.checkIcon} />
                            )}
                        </View>
                        <Text style={styles.description}>
                            Required to remind you of your tasks and routines.
                        </Text>
                        {!status.notifications && (
                            <TouchableOpacity style={styles.actionButton} onPress={handleRequestNotifications}>
                                <Text style={styles.actionButtonText}>Turn on Notifications</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {Platform.OS === 'android' && (
                        <View style={styles.section}>
                            <View style={styles.headerRow}>
                                <Ionicons 
                                    name="battery-charging" 
                                    size={24} 
                                    color={status.battery ? colors.success : colors.primary} 
                                />
                                <Text style={styles.sectionTitle}>Battery Optimization</Text>
                                {status.battery && (
                                    <Ionicons name="checkmark-circle" size={24} color={colors.success} style={styles.checkIcon} />
                                )}
                            </View>
                            <Text style={styles.description}>
                                Android may delay notifications to save battery. Please choose "Unrestricted" or disable optimization for DayToday.
                            </Text>
                            {!status.battery && (
                                <TouchableOpacity style={styles.actionButton} onPress={handleBatteryOptimization}>
                                    <Text style={styles.actionButtonText}>Fix Battery Settings</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}

                    <TouchableOpacity 
                        style={[styles.continueButton, !isAllGranted && styles.disabledButton]} 
                        onPress={onComplete}
                        disabled={!isAllGranted}
                    >
                        <Text style={styles.continueButtonText}>Continue to App</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)', // Dim background
        justifyContent: 'center',
        padding: spacing.l,
    },
    content: {
        backgroundColor: colors.surface,
        borderRadius: 24,
        padding: spacing.xl,
        ...shadows.medium,
    },
    title: {
        ...typography.h2,
        marginBottom: spacing.s,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: spacing.xl,
    },
    section: {
        marginBottom: spacing.l,
        padding: spacing.m,
        backgroundColor: colors.background,
        borderRadius: 16,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.s,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
        marginLeft: spacing.s,
        flex: 1,
    },
    checkIcon: {
        marginLeft: spacing.s,
    },
    description: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: spacing.m,
        lineHeight: 20,
    },
    actionButton: {
        backgroundColor: colors.primary,
        paddingVertical: spacing.s,
        paddingHorizontal: spacing.m,
        borderRadius: 8,
        alignSelf: 'flex-start',
    },
    actionButtonText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 14,
    },
    continueButton: {
        backgroundColor: colors.primary,
        paddingVertical: spacing.m,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: spacing.m,
    },
    disabledButton: {
        backgroundColor: colors.textTertiary,
        opacity: 0.7,
    },
    continueButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
