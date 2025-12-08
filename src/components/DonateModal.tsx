import React from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, Linking, Platform, Clipboard, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, shadows } from '../theme';
import * as Haptics from 'expo-haptics';

interface DonateModalProps {
    visible: boolean;
    onClose: () => void;
}

export const DonateModal: React.FC<DonateModalProps> = ({ visible, onClose }) => {
    const upiId = 'kraj280597@okaxis';
    const upiUrl = `upi://pay?pa=${upiId}&pn=Kraj&cu=INR`;

    const handleCopy = () => {
        Clipboard.setString(upiId);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Copied', 'UPI ID copied to clipboard');
    };

    const handleDonate = () => {
        Haptics.selectionAsync();
        Linking.openURL(upiUrl).catch(err => {
            console.error("Couldn't load page", err);
            Alert.alert('Error', 'Could not open UPI app. Please copy the UPI ID and use your preferred payment app.');
        });
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <TouchableOpacity 
                style={styles.overlay} 
                activeOpacity={1} 
                onPress={onClose}
            >
                <TouchableOpacity 
                    activeOpacity={1} 
                    style={styles.modalContainer}
                    onPress={e => e.stopPropagation()}
                >
                    <View style={styles.handle} />
                    
                    <View style={styles.header}>
                        <Text style={styles.title}>Buy me a coffee</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.content}>
                        <View style={styles.qrContainer}>
                            <View style={styles.qrWrapper}>
                                <Image 
                                    source={require('../../assets/gpayqr.png')} 
                                    style={styles.qrImage}
                                    resizeMode="contain"
                                />
                            </View>
                            <Text style={styles.qrText}>Scan to Pay</Text>
                        </View>

                        <View style={styles.upiContainer}>
                            <Text style={styles.upiLabel}>UPI ID</Text>
                            <View style={styles.upiRow}>
                                <Text style={styles.upiValue}>{upiId}</Text>
                                <TouchableOpacity onPress={handleCopy} style={styles.copyButton}>
                                    <Ionicons name="copy-outline" size={20} color={colors.primary} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <TouchableOpacity 
                            style={styles.donateButton}
                            onPress={handleDonate}
                        >
                            <Ionicons name="logo-google" size={20} color="white" style={{ marginRight: 8 }} />
                            <Text style={styles.donateButtonText}>Buy me a coffee (GPay)</Text>
                        </TouchableOpacity>

                        <View style={styles.footer}>
                            <Text style={styles.footerText}>Your support keeps DayToday ad-free!</Text>
                        </View>
                    </View>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'transparent',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: colors.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        ...shadows.medium,
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: colors.border,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.l,
        paddingBottom: spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: colors.background,
    },
    title: {
        ...typography.h3,
    },
    closeButton: {
        padding: 4,
    },
    content: {
        padding: spacing.l,
        alignItems: 'center',
    },
    qrContainer: {
        marginBottom: spacing.l,
        alignItems: 'center',
    },
    qrWrapper: {
        padding: spacing.s,
        backgroundColor: 'white',
        borderRadius: 16,
        ...shadows.small,
    },
    qrImage: {
        width: 200,
        height: 200,
    },
    qrText: {
        marginTop: 12,
        fontSize: 12,
        color: colors.textSecondary,
        fontWeight: '600',
    },
    upiContainer: {
        width: '100%',
        backgroundColor: colors.background,
        borderRadius: 12,
        padding: spacing.m,
        marginBottom: spacing.l,
    },
    upiLabel: {
        fontSize: 12,
        color: colors.textSecondary,
        marginBottom: 4,
        textTransform: 'uppercase',
        fontWeight: '600',
    },
    upiRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    upiValue: {
        fontSize: 16,
        color: colors.text,
        fontWeight: '500',
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    copyButton: {
        padding: 4,
    },
    donateButton: {
        flexDirection: 'row',
        backgroundColor: colors.primary,
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        marginBottom: spacing.l,
        ...shadows.small,
    },
    donateButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    footer: {
        marginTop: spacing.s,
    },
    footerText: {
        fontSize: 12,
        color: colors.textSecondary,
        fontStyle: 'italic',
    },
});
