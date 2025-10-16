import React, { useState, useEffect } from "react";

const LicenseActivation = ({ onActivationSuccess, onSkip = null }) => {
    const [licenseKey, setLicenseKey] = useState("");
    const [isActivating, setIsActivating] = useState(false);
    const [error, setError] = useState("");
    const [deviceFingerprint, setDeviceFingerprint] = useState("");
    const [showAdvanced, setShowAdvanced] = useState(false);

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
        // Get device fingerprint saat component mount
        fetchDeviceFingerprint();
    }, []);

    const fetchDeviceFingerprint = async () => {
        try {
            const fingerprint = await window.electronAPI.getDeviceFingerprint();
            setDeviceFingerprint(fingerprint.substring(0, 8) + "...");
        } catch (err) {
            console.error("Failed to get device fingerprint:", err);
        }
    };

    const formatLicenseKey = (value) => {
        // Remove all non-alphanumeric characters
        const cleaned = value.replace(/[^A-Z0-9]/gi, "").toUpperCase();

        // Add hyphens every 4 characters
        const formatted = cleaned.match(/.{1,4}/g)?.join("-") || "";

        // Limit to 19 characters (XXXX-XXXX-XXXX-XXXX)
        return formatted.substring(0, 19);
    };

    const handleLicenseKeyChange = (e) => {
        const formatted = formatLicenseKey(e.target.value);
        setLicenseKey(formatted);
        setError(""); // Clear error when user types
    };

    const handleActivation = async () => {
        if (!licenseKey) {
            setError("Please enter a license key");
            return;
        }

        if (licenseKey.length !== 19) {
            setError("License key must be in format: XXXX-XXXX-XXXX-XXXX");
            return;
        }

        setIsActivating(true);
        setError("");

        try {
            // Step 1: Check license status first
            console.log("🔍 Checking license status...");
            const statusCheck = await window.electronAPI.checkLicenseStatus(licenseKey);

            if (!statusCheck.valid) {
                // Handle sanitized error responses
                if (statusCheck.category && statusCheck.suggestions) {
                    // New sanitized error format
                    setError(statusCheck.error);

                    // Log suggestions untuk debugging (tidak ditampilkan ke user)
                    console.info("Error suggestions:", statusCheck.suggestions);
                } else {
                    // Fallback untuk format error lama
                    switch (statusCheck.code) {
                        case "INVALID_FORMAT":
                            setError("Invalid license key format. Please check your license key.");
                            break;
                        case "LICENSE_NOT_FOUND":
                            setError(
                                "License not found. Please check your license key and try again."
                            );
                            break;
                        case "LICENSE_EXPIRED":
                            setError("Your license has expired. Please renew your license.");
                            break;
                        case "LICENSE_REVOKED":
                            setError("License has been deactivated. Please contact support.");
                            break;
                        case "MAX_ACTIVATIONS_REACHED": {
                            const { current_activations, max_activations } = statusCheck.data || {};
                            setError(
                                `License activation limit reached (${current_activations}/${max_activations}). ` +
                                    "Please contact support for assistance."
                            );
                            break;
                        }
                        case "CONNECTION_ERROR":
                        case "CONNECTION_REFUSED":
                        case "CONNECTION_TIMEOUT":
                            setError(
                                "Unable to connect to license service. Please check your internet connection and try again."
                            );
                            break;
                        default:
                            setError(
                                "License validation failed. Please try again or contact support."
                            );
                    }
                }
                setIsActivating(false);
                return;
            }

            // Step 2: Proceed with activation using smart activation
            console.log("✅ License is valid, proceeding with activation...");
            const result = await window.electronAPI.smartActivateLicense(licenseKey);

            if (result.success) {
                console.log("🎉 License activated successfully:", result);
                console.log("📋 License data to be sent:", result.data);

                // Show appropriate success message based on previous status
                if (statusCheck.status === "inactive") {
                    console.log("📝 License status changed from inactive to active");
                }

                console.log("📤 Calling onActivationSuccess with data:", result.data);
                onActivationSuccess(result.data);
            } else {
                // Handle sanitized activation errors
                if (result.category && result.suggestions) {
                    // New sanitized error format
                    setError(result.error);

                    // Special handling untuk ALREADY_ACTIVATED
                    if (result.code === "ALREADY_ACTIVATED") {
                        onActivationSuccess(result.data);
                    }
                } else {
                    // Fallback untuk format error lama
                    switch (result.code) {
                        case "ALREADY_ACTIVATED":
                            setError("License is already activated on this device");
                            onActivationSuccess(result.data);
                            break;
                        case "CONNECTION_ERROR":
                        case "CONNECTION_REFUSED":
                        case "CONNECTION_TIMEOUT":
                            setError(
                                "Unable to connect to license service. Please check your internet connection."
                            );
                            break;
                        default:
                            setError(
                                "License activation failed. Please try again or contact support."
                            );
                    }
                }
            }
        } catch (err) {
            // Generic network error
            setError(
                "Unable to connect to license service. Please check your internet connection and try again."
            );
            // Log original error untuk debugging (tidak terlihat user)
            console.error("Activation network error:", err);
        } finally {
            setIsActivating(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === "Enter" && !isActivating) {
            handleActivation();
        }
    };

    return (
        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
            <div className="bg-base-100 rounded-lg shadow-2xl max-w-md w-full mx-4 pointer-events-auto">
                {/* Header */}
                <div className="bg-primary text-primary-content px-6 py-4 rounded-t-lg">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-content bg-opacity-20 rounded-full flex items-center justify-center">
                            🔐
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">License Activation</h2>
                            <p className="text-sm opacity-90">OrSync (Orbit Synchronization)</p>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="p-6">
                    <div className="mb-6">
                        <p className="text-base-content/70 mb-4">
                            Please enter your license key to activate OrSync. This is required for
                            first-time setup.
                        </p>

                        {/* Device Information */}
                        <div className="bg-base-200 rounded-lg p-3 mb-4">
                            <div className="text-sm">
                                <div className="flex justify-between items-center">
                                    <span className="text-base-content/60">Device ID:</span>
                                    <span className="font-mono text-xs">{deviceFingerprint}</span>
                                </div>
                                <div className="flex justify-between items-center mt-1">
                                    <span className="text-base-content/60">Version:</span>
                                    <span className="text-xs">25.0.0</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* License Key Input */}
                    <div className="form-control mb-4">
                        <label className="label">
                            <span className="label-text font-medium">License Key</span>
                            <span className="label-text-alt text-error">* Required</span>
                        </label>
                        {/* Buat lebar formnya seuai dengan container */}
                        <input
                            type="text"
                            placeholder="XXXX-XXXX-XXXX-XXXX"
                            className={`input input-bordered w-full text-center font-mono tracking-wider ${
                                error ? "input-error" : ""
                            }`}
                            value={licenseKey}
                            onChange={handleLicenseKeyChange}
                            onKeyPress={handleKeyPress}
                            maxLength={19}
                            disabled={isActivating}
                        />
                        {error && (
                            <div className="alert alert-error mt-3">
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
                                        <div className="font-medium text-sm mb-2">
                                            {error.includes("expired")
                                                ? "License Expired"
                                                : error.includes("revoked")
                                                ? "License Revoked"
                                                : error.includes("not found")
                                                ? "License Not Found"
                                                : error.includes("connection")
                                                ? "Connection Error"
                                                : "License Error"}
                                        </div>
                                        <div className="text-sm opacity-90 mb-3">{error}</div>

                                        {error.includes("expired") && (
                                            <div className="bg-warning bg-opacity-10 border border-warning border-opacity-20 rounded-lg p-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-lg">💡</span>
                                                    <div className="flex-1">
                                                        <div className="font-medium text-sm">
                                                            What can you do?
                                                        </div>
                                                        <ul className="text-xs mt-1 space-y-1 opacity-80">
                                                            <li>
                                                                • Contact support for license
                                                                renewal
                                                            </li>
                                                            <li>
                                                                • Visit our website to extend your
                                                                license
                                                            </li>
                                                            <li>
                                                                • Check if you have other valid
                                                                licenses
                                                            </li>
                                                        </ul>
                                                        {/* Action buttons inside the expired-info box */}
                                                        <div className="mt-3 flex flex-wrap gap-2">
                                                            <button
                                                                className="btn btn-sm btn-primary"
                                                                onClick={handleActivation}
                                                                disabled={isActivating}
                                                            >
                                                                Activate Now
                                                            </button>

                                                            {onSkip && (
                                                                <button
                                                                    className="btn btn-sm btn-ghost"
                                                                    onClick={onSkip}
                                                                    disabled={isActivating}
                                                                >
                                                                    Continue in Limited Mode
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {error.includes("revoked") && (
                                            <div className="bg-info bg-opacity-10 border border-info border-opacity-20 rounded-lg p-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-lg">📞</span>
                                                    <div className="flex-1">
                                                        <div className="font-medium text-sm">
                                                            Need assistance?
                                                        </div>
                                                        <div className="text-xs mt-1 opacity-80">
                                                            Contact our support team for license
                                                            restoration or clarification
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {error.includes("connection") && (
                                            <div className="bg-warning bg-opacity-10 border border-warning border-opacity-20 rounded-lg p-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-lg">🔄</span>
                                                    <div className="flex-1">
                                                        <div className="font-medium text-sm">
                                                            Connection Issue
                                                        </div>
                                                        <div className="text-xs mt-1 opacity-80">
                                                            Try again in a few moments or check your
                                                            internet connection
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Advanced Info (Collapsible) */}
                    <div className="mb-6">
                        <button
                            type="button"
                            className="text-sm text-base-content/60 hover:text-base-content flex items-center gap-1"
                            onClick={() => setShowAdvanced(!showAdvanced)}
                        >
                            <span
                                className={`transform transition-transform ${
                                    showAdvanced ? "rotate-90" : ""
                                }`}
                            >
                                ▶
                            </span>
                            Advanced Information
                        </button>

                        {showAdvanced && (
                            <div className="mt-2 text-xs text-base-content/60 bg-base-200 rounded p-3">
                                <p>• License will be bound to this device hardware</p>
                                <p>• Internet connection required for activation</p>
                                <p>• Contact support if you need to transfer license</p>
                                <p>• Offline usage supported after activation</p>
                            </div>
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col gap-3">
                        <button
                            className={`btn btn-primary ${isActivating ? "loading" : ""}`}
                            onClick={handleActivation}
                            disabled={isActivating || !licenseKey}
                        >
                            {isActivating ? "Activating..." : "Activate License"}
                        </button>

                        {onSkip && (
                            <button
                                className="btn btn-ghost btn-sm"
                                onClick={onSkip}
                                disabled={isActivating}
                            >
                                Continue without activation (Limited Mode)
                            </button>
                        )}
                    </div>

                    {/* Footer Info */}
                    <div className="mt-6 pt-4 border-t border-base-200">
                        <p className="text-xs text-base-content/50 text-center">
                            Need a free license? Contact{" "}
                            <a
                                href="mailto:dicka.ariptian.rahayu@brin.go.id?subject=Free%20License%20Request%20for%20OrSync&body=Dear%20BRIN%2C%0A%0AI%20would%20like%20to%20request%20a%20free%20license%20for%20OrSync.%20Here%20are%20my%20details%3A%0A%0AName%3A%20%0AEmail%3A%20%0AAffiliation%2FInstitution%3A%20%0ACountry%3A%20%0APurpose%20of%20Use%20(e.g.%2C%20academic%20research%2C%20non-commercial%20project)%3A%20%0A%0AThank%20you%20for%20your%20consideration."
                                className="text-blue-600 font-medium cursor-pointer hover:underline"
                            >
                                Request a free license
                            </a>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LicenseActivation;
