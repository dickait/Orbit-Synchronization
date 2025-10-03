import React, { useState, useEffect } from "react";
import LicenseActivation from "./LicenseActivation";

const LicenseManager = ({ children, onLicenseVerified }) => {
    const [licenseStatus, setLicenseStatus] = useState("checking"); // checking, activated, not_activated, expired, error
    const [licenseInfo, setLicenseInfo] = useState(null);
    const [showActivation, setShowActivation] = useState(false);
    const [error, setError] = useState("");
    const [isLimitedMode, setIsLimitedMode] = useState(false);

    useEffect(() => {
        checkLicenseStatus();
    }, []);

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

                if (onLicenseVerified) {
                    onLicenseVerified(info);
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

        if (onLicenseVerified) {
            onLicenseVerified(data);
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
                </div>
            )}

            {/* License Info in Development */}
            {process.env.NODE_ENV === "development" && licenseInfo && (
                <div className="fixed bottom-4 right-4 bg-base-100 rounded-lg shadow-lg p-3 text-xs max-w-xs">
                    <div className="font-medium text-success mb-1">License Active</div>
                    <div>Product: {licenseInfo.product_name}</div>
                    <div>User: {licenseInfo.user_name}</div>
                    <div>
                        Valid Until:{" "}
                        {licenseInfo.valid_until
                            ? new Date(licenseInfo.valid_until).toLocaleDateString()
                            : "Unlimited"}
                    </div>
                </div>
            )}
        </>
    );
};

export default LicenseManager;
