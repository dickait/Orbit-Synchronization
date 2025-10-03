import React, { useState, useEffect } from "react";
import LicenseActivation from "./LicenseActivation";

const LicenseManager = ({ children, onLicenseVerified }) => {
    const [licenseStatus, setLicenseStatus] = useState("checking"); // checking, activated, not_activated, expired, error
    const [licenseInfo, setLicenseInfo] = useState(null);
    const [showActivation, setShowActivation] = useState(false);
    const [error, setError] = useState("");
    const [isLimitedMode, setIsLimitedMode] = useState(false);
    const [periodicCheckInterval, setPeriodicCheckInterval] = useState(null);

    useEffect(() => {
        checkLicenseStatus();

        // Cleanup interval saat component unmount
        return () => {
            if (periodicCheckInterval) {
                clearInterval(periodicCheckInterval);
            }
        };
    }, []);

    // Start periodic license check every 5 minutes
    const startPeriodicCheck = () => {
        // Clear existing interval jika ada
        if (periodicCheckInterval) {
            clearInterval(periodicCheckInterval);
        }

        // Set interval check setiap 30 detik untuk testing (bisa diubah ke 300000 untuk production)
        const intervalId = setInterval(async () => {
            console.log("🔍 Performing periodic license check...");
            await periodicLicenseCheck();
        }, 30000); // 30 detik untuk testing

        setPeriodicCheckInterval(intervalId);
        console.log("✅ Periodic license check started (every 5 minutes)");
    };

    // Stop periodic check
    const stopPeriodicCheck = () => {
        if (periodicCheckInterval) {
            clearInterval(periodicCheckInterval);
            setPeriodicCheckInterval(null);
            console.log("🛑 Periodic license check stopped");
        }
    };

    // Periodic license check (background check tanpa loading screen)
    const periodicLicenseCheck = async () => {
        try {
            const verification = await window.electronAPI.verifyLicense();

            if (!verification.valid) {
                console.warn(
                    "⚠️ License verification failed during periodic check:",
                    verification.error
                );

                // Handle specific cases
                switch (verification.code) {
                    case "NOT_ACTIVATED":
                    case "HARDWARE_CHANGED":
                        console.log("🚨 License deactivated - switching to limited mode");
                        handleLicenseDeactivated(
                            "License has been deactivated. Switching to limited mode."
                        );
                        break;
                    case "EXPIRED":
                        console.log("⏰ License expired - switching to limited mode");
                        handleLicenseDeactivated("License has expired. Switching to limited mode.");
                        break;
                    case "INACTIVE":
                        console.log("❌ License inactive - switching to limited mode");
                        handleLicenseDeactivated("License is inactive. Switching to limited mode.");
                        break;
                    default:
                        console.log("❓ License verification failed - switching to limited mode");
                        handleLicenseDeactivated(
                            "License verification failed. Switching to limited mode."
                        );
                }
            } else {
                console.log("✅ Periodic license check passed");
                console.log("Current isLimitedMode state:", isLimitedMode);
                console.log("Current licenseStatus:", licenseStatus);

                // Jika sebelumnya dalam limited mode atau status belum activated, kembalikan ke activated mode
                if (isLimitedMode || licenseStatus !== "activated") {
                    console.log("🔄 License reactivated - switching back to full mode");
                    await handleLicenseReactivated();
                } else {
                    console.log("License already in full mode, no action needed");
                }
            }
        } catch (err) {
            console.error("💥 Periodic license check error:", err);
            // Tidak langsung switch ke limited mode untuk error jaringan
        }
    };

    // Handle license deactivation
    const handleLicenseDeactivated = (message) => {
        console.log("🚨 handleLicenseDeactivated called with message:", message);
        setLicenseStatus("not_activated");
        setLicenseInfo(null);
        setIsLimitedMode(true);
        setError(message);
        // DON'T stop periodic check - we want to keep monitoring for reactivation
        // stopPeriodicCheck();
        console.log("🚨 Limited mode activated, isLimitedMode set to true");

        // Show notification to user
        if (window.electronAPI && window.electronAPI.showNotification) {
            window.electronAPI.showNotification({
                title: "License Deactivated",
                body: message,
                type: "warning",
            });
        }

        // Notify parent component untuk switch ke limited mode
        if (onLicenseVerified) {
            onLicenseVerified(null, true); // limited mode
        }
    };

    // Handle license reactivation (kembali dari limited mode ke full mode)
    const handleLicenseReactivated = async () => {
        try {
            console.log("🔄 handleLicenseReactivated called - getting fresh license info...");

            // Get fresh license info
            const info = await window.electronAPI.getLicenseInfo();
            console.log("Fresh license info received:", info);

            setLicenseStatus("activated");
            setLicenseInfo(info);
            setIsLimitedMode(false); // Remove limited mode
            setError("");

            console.log(
                "✅ States updated - isLimitedMode set to false, licenseStatus set to activated"
            );

            // Show success notification
            if (window.electronAPI && window.electronAPI.showNotification) {
                window.electronAPI.showNotification({
                    title: "License Reactivated",
                    body: "License is now active. Full features restored.",
                    type: "success",
                });
            }

            // Notify parent component untuk switch ke full mode
            if (onLicenseVerified) {
                console.log("🔄 Notifying parent component with full mode");
                onLicenseVerified(info, false); // full mode
            }
        } catch (err) {
            console.error("Failed to reactivate license:", err);
        }
    };

    const checkLicenseStatus = async () => {
        try {
            setLicenseStatus("checking");

            // Check if license is activated
            const isActivated = await window.electronAPI.isLicenseActivated();

            if (!isActivated) {
                setLicenseStatus("not_activated");
                setShowActivation(true);
                return;
            }

            // Verify license
            const verification = await window.electronAPI.verifyLicense();

            if (verification.valid) {
                setLicenseStatus("activated");
                const info = await window.electronAPI.getLicenseInfo();
                setLicenseInfo(info);
                setIsLimitedMode(false); // Ensure limited mode is disabled

                // Start periodic check untuk monitor license status
                startPeriodicCheck();

                if (onLicenseVerified) {
                    onLicenseVerified(info, false); // full mode
                }
            } else {
                // Handle different error codes
                switch (verification.code) {
                    case "EXPIRED":
                        setLicenseStatus("expired");
                        setError("Your license has expired. Please renew your license.");
                        break;
                    case "HARDWARE_CHANGED":
                        setLicenseStatus("error");
                        setError("Hardware change detected. Please reactivate your license.");
                        setShowActivation(true);
                        break;
                    case "NOT_ACTIVATED":
                        setLicenseStatus("not_activated");
                        setShowActivation(true);
                        break;
                    default:
                        setLicenseStatus("error");
                        setError(verification.error || "License verification failed");
                }
            }
        } catch (err) {
            console.error("License check failed:", err);
            setLicenseStatus("error");
            setError("Unable to verify license. Check your connection.");
        }
    };

    const handleActivationSuccess = async (data) => {
        setShowActivation(false);
        setLicenseStatus("activated");
        setLicenseInfo(data);
        setError("");
        setIsLimitedMode(false); // Remove limited mode flag

        // Start periodic check setelah activation berhasil
        startPeriodicCheck();

        if (onLicenseVerified) {
            onLicenseVerified(data, false); // full mode
        }
    };

    const handleSkipActivation = () => {
        setShowActivation(false);
        setLicenseStatus("not_activated");
        setIsLimitedMode(true);
        setError("");

        // Allow limited access to the app
        if (onLicenseVerified) {
            onLicenseVerified(null, true); // Pass limited mode flag
        }
    };

    const handleRetry = () => {
        setError("");
        checkLicenseStatus();
    };

    const handleReactivate = () => {
        setShowActivation(true);
        setError("");
    };

    // Manual refresh license status
    const refreshLicenseStatus = async () => {
        console.log("🔄 Manual license status refresh triggered");
        setError("");
        await checkLicenseStatus();
    };

    // Loading screen
    if (licenseStatus === "checking") {
        return (
            <div className="min-h-screen bg-base-200 flex items-center justify-center">
                <div className="text-center">
                    <div className="loading loading-spinner loading-lg text-primary mb-4"></div>
                    <h2 className="text-xl font-semibold mb-2">OrSync</h2>
                    <p className="text-base-content/60">Verifying license...</p>
                </div>
            </div>
        );
    }

    // License activation modal
    if (showActivation) {
        return (
            <div className="min-h-screen bg-base-200 flex items-center justify-center">
                <LicenseActivation
                    onActivationSuccess={handleActivationSuccess}
                    onSkip={licenseStatus === "not_activated" ? handleSkipActivation : null}
                />
            </div>
        );
    }

    // Error states
    if (licenseStatus === "error" || licenseStatus === "expired") {
        return (
            <div className="min-h-screen bg-base-200 flex items-center justify-center">
                <div className="bg-base-100 rounded-lg shadow-lg max-w-md w-full mx-4 p-6">
                    <div className="text-center">
                        <div className="w-16 h-16 bg-error bg-opacity-10 rounded-full flex items-center justify-center mx-auto mb-4">
                            {licenseStatus === "expired" ? "⏰" : "❌"}
                        </div>

                        <h2 className="text-xl font-bold text-error mb-2">
                            {licenseStatus === "expired" ? "License Expired" : "License Error"}
                        </h2>

                        <p className="text-base-content/70 mb-6">{error}</p>

                        <div className="flex flex-col gap-3">
                            {licenseStatus === "error" && (
                                <button className="btn btn-primary" onClick={handleReactivate}>
                                    Reactivate License
                                </button>
                            )}

                            <button className="btn btn-ghost" onClick={handleRetry}>
                                Retry Verification
                            </button>

                            {licenseStatus !== "expired" && (
                                <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={handleSkipActivation}
                                >
                                    Continue in Limited Mode
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Successfully activated or limited mode - render the app
    return (
        <>
            {children}

            {/* Limited Mode Banner */}
            {isLimitedMode && (
                <div className="fixed top-0 left-0 right-0 bg-warning text-warning-content p-2 text-center text-sm z-50">
                    <span className="font-medium">Limited Mode Active</span> - Some features may be
                    restricted.
                    <button
                        className="ml-2 underline hover:no-underline"
                        onClick={() => setShowActivation(true)}
                    >
                        Activate License
                    </button>
                    <button
                        className="ml-2 underline hover:no-underline"
                        onClick={refreshLicenseStatus}
                    >
                        🔄 Refresh
                    </button>
                </div>
            )}
        </>
    );
};

export default LicenseManager;
