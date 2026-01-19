import React, { useState, useEffect } from "react";
import LicenseActivation from "./LicenseActivation";

const LicenseManager = ({ children, onLicenseVerified }) => {
    const [licenseStatus, setLicenseStatus] = useState("checking"); // checking, activated, not_activated, expired, error
    const [licenseInfo, setLicenseInfo] = useState(null);
    const [showActivation, setShowActivation] = useState(false);
    const [error, setError] = useState("");
    const [periodicCheckInterval, setPeriodicCheckInterval] = useState(null);

    // Helper function to format date in Indonesian locale
    const formatDate = (dateString) => {
        if (!dateString) return "Unknown";
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString("id-ID", {
                year: "numeric",
                month: "long",
                day: "numeric",
            });
        } catch {
            return dateString;
        }
    };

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
                console.log("Current licenseInfo state:", licenseInfo);
                console.log("Current licenseStatus:", licenseStatus);

                // Jika sebelumnya dalam limited mode (licenseInfo null) atau status belum activated, kembalikan ke activated mode
                if (!licenseInfo || licenseStatus !== "activated") {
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
        setError(message);
        // DON'T stop periodic check - we want to keep monitoring for reactivation
        // stopPeriodicCheck();
        console.log("🚨 Limited mode activated, licenseInfo set to null");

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
            setError("");

            console.log(
                "✅ States updated - licenseInfo populated, licenseStatus set to activated"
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

                // Start periodic check untuk monitor license status
                startPeriodicCheck();

                if (onLicenseVerified) {
                    onLicenseVerified(info, false); // full mode
                }
            } else {
                // Handle different error codes with enhanced logic
                switch (verification.code) {
                    case "EXPIRED":
                    case "LICENSE_EXPIRED":
                        setLicenseStatus("expired");
                        setError("Your license has expired. Please renew your license.");
                        break;
                    case "LICENSE_REVOKED":
                        setLicenseStatus("revoked");
                        setError(
                            "License has been revoked and cannot be used. Please contact support."
                        );
                        break;
                    case "HARDWARE_CHANGED":
                        setLicenseStatus("error");
                        setError("Hardware change detected. Please reactivate your license.");
                        setShowActivation(true);
                        break;
                    case "NOT_ACTIVATED":
                    case "LICENSE_NOT_FOUND":
                        setLicenseStatus("not_activated");
                        setShowActivation(true);
                        break;
                    case "INACTIVE":
                    case "LICENSE_INACTIVE":
                        setLicenseStatus("inactive");
                        setShowActivation(true);
                        setError(
                            "License found but inactive. Please activate to use full features."
                        );
                        break;
                    case "CONNECTION_ERROR":
                        setLicenseStatus("error");
                        setError(
                            "Database connection error. Please check your connection and try again."
                        );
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
        console.log("🎉 License activation success, data received:", data);

        setShowActivation(false);
        setLicenseStatus("activated");
        setLicenseInfo(data);
        setError("");

        // Start periodic check setelah activation berhasil
        startPeriodicCheck();

        console.log("📤 Calling onLicenseVerified with data:", data, "and fullMode flag");
        if (onLicenseVerified) {
            // Use setTimeout to ensure state updates are processed
            setTimeout(() => {
                onLicenseVerified(data, false); // full mode
            }, 100);
        }

        console.log("✅ License activation success handling completed");
    };

    const handleSkipActivation = () => {
        setShowActivation(false);
        setLicenseStatus("not_activated");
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

    // License activation as overlay (non-blocking)
    if (showActivation) {
        return (
            <>
                {children}
                <LicenseActivation
                    onActivationSuccess={handleActivationSuccess}
                    onSkip={
                        // Allow skip untuk semua status kecuali yang sudah active/valid
                        licenseStatus !== "active" && licenseStatus !== "valid"
                            ? handleSkipActivation
                            : null
                    }
                />
            </>
        );
    }

    // Error states - handles expired, revoked, and other errors
    if (licenseStatus === "error" || licenseStatus === "expired" || licenseStatus === "revoked") {
        const getStatusInfo = () => {
            switch (licenseStatus) {
                case "expired":
                    return { icon: "⏰", title: "License Expired", color: "text-warning" };
                case "revoked":
                    return { icon: "🚫", title: "License Revoked", color: "text-error" };
                default:
                    return { icon: "❌", title: "License Error", color: "text-error" };
            }
        };

        const statusInfo = getStatusInfo();
        const canReactivate = licenseStatus === "error";
        const canSkip = licenseStatus !== "expired" && licenseStatus !== "revoked";

        return (
            <div className="min-h-screen bg-base-200 flex items-center justify-center">
                <div className="bg-base-100 rounded-lg shadow-lg max-w-md w-full mx-4 p-6">
                    <div className="text-center">
                        <div className="w-16 h-16 bg-error bg-opacity-10 rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="text-2xl">{statusInfo.icon}</span>
                        </div>

                        <h2 className={`text-xl font-bold ${statusInfo.color} mb-2`}>
                            {statusInfo.title}
                        </h2>

                        <div className="mb-6">
                            <div className="alert alert-error">
                                <div className="flex items-start gap-3 w-full">
                                    <div className="flex-shrink-0 mt-0.5">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            className="h-5 w-5"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                                            />
                                        </svg>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm leading-relaxed mb-3">{error}</div>

                                        {licenseStatus === "expired" && (
                                            <div className="bg-warning bg-opacity-10 border border-warning border-opacity-20 rounded-lg p-3">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-lg flex-shrink-0">
                                                        💡
                                                    </span>
                                                    <div className="flex-1">
                                                        <div className="font-medium text-sm mb-2">
                                                            What can you do?
                                                        </div>
                                                        <ul className="text-xs space-y-1 opacity-80">
                                                            <li className="flex items-center gap-1">
                                                                <span>•</span>
                                                                <span>
                                                                    Contact support for license
                                                                    renewal
                                                                </span>
                                                            </li>
                                                            <li className="flex items-center gap-1">
                                                                <span>•</span>
                                                                <span>
                                                                    Visit our website to extend your
                                                                    license
                                                                </span>
                                                            </li>
                                                            <li className="flex items-center gap-1">
                                                                <span>•</span>
                                                                <span>
                                                                    Check if you have other valid
                                                                    licenses
                                                                </span>
                                                            </li>
                                                        </ul>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {licenseStatus === "revoked" && (
                                            <div className="bg-info bg-opacity-10 border border-info border-opacity-20 rounded-lg p-3">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-lg flex-shrink-0">
                                                        📞
                                                    </span>
                                                    <div className="flex-1">
                                                        <div className="font-medium text-sm mb-2">
                                                            Need assistance?
                                                        </div>
                                                        <div className="text-xs opacity-80">
                                                            Contact our support team for license
                                                            restoration or clarification
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3">
                            {/* If expired, allow user to open the activation form or continue in limited mode */}
                            {licenseStatus === "expired" && (
                                <>
                                    <button className="btn btn-primary" onClick={handleReactivate}>
                                        Open Activation Form
                                    </button>

                                    <button
                                        className="btn btn-ghost btn-sm"
                                        onClick={handleSkipActivation}
                                    >
                                        Continue in Limited Mode
                                    </button>
                                </>
                            )}

                            {canReactivate && licenseStatus !== "expired" && (
                                <button className="btn btn-primary" onClick={handleReactivate}>
                                    Reactivate License
                                </button>
                            )}

                            <button className="btn btn-ghost" onClick={handleRetry}>
                                Retry Verification
                            </button>

                            {canSkip && licenseStatus !== "expired" && (
                                <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={handleSkipActivation}
                                >
                                    Continue in Limited Mode
                                </button>
                            )}

                            {licenseStatus === "revoked" && (
                                <div className="mt-4 p-3 bg-warning bg-opacity-10 rounded-lg">
                                    <p className="text-sm text-base-content/60">
                                        📞 Contact support for license restoration
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Successfully activated or limited mode - render the app
    return <>{children}</>;
};

export default LicenseManager;
