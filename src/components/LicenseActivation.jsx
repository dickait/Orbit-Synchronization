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
                // Handle different error cases with specific messages
                switch (statusCheck.code) {
                    case "INVALID_FORMAT":
                        setError("Invalid license key format");
                        break;
                    case "LICENSE_NOT_FOUND":
                        setError("License not found in database. Please check your license key.");
                        break;
                    case "LICENSE_EXPIRED":
                        setError(
                            `License has expired on ${formatDate(
                                statusCheck.data?.valid_until
                            )}. Please renew your license.`
                        );
                        break;
                    case "LICENSE_REVOKED":
                        setError(
                            "License has been revoked and cannot be used. Please contact support."
                        );
                        break;
                    case "MAX_ACTIVATIONS_REACHED": {
                        const { current_activations, max_activations } = statusCheck.data || {};
                        setError(
                            `Maximum activations reached (${current_activations}/${max_activations}). ` +
                            "Please deactivate the license on another device first, or contact support for additional activations."
                        );
                        break;
                    }
                    case "CONNECTION_ERROR":
                        setError("Database connection error. Please try again.");
                        break;
                    default:
                        setError(statusCheck.error || "License validation failed");
                }
                setIsActivating(false);
                return;
            }

            // Step 2: Proceed with activation using smart activation
            console.log("✅ License is valid, proceeding with activation...");
            const result = await window.electronAPI.smartActivateLicense(licenseKey);

            if (result.success) {
                console.log("🎉 License activated successfully:", result);
                
                // Show appropriate success message based on previous status
                if (statusCheck.status === "inactive") {
                    console.log("📝 License status changed from inactive to active");
                }
                
                onActivationSuccess(result.data);
            } else {
                // Handle activation-specific errors
                switch (result.code) {
                    case "ALREADY_ACTIVATED":
                        setError("License is already activated on this device");
                        // Still call success since license is working
                        onActivationSuccess(result.data);
                        break;
                    case "CONNECTION_ERROR":
                        setError("Database connection error. Please try again.");
                        break;
                    default:
                        setError(result.error || "Activation failed");
                }
            }
        } catch (err) {
            setError("Network error: Unable to connect to license server");
            console.error("Activation error:", err);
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
                            Need a license? Contact{" "}
                            <span className="text-primary cursor-pointer hover:underline">
                                <p className="text-blue-600 font-medium cursor-pointer hover:underline">
                                    <a href="mailto:dicka.ariptian.rahayu@brin.go.id?subject=License%20Purchase%20for%20OrSync&body=Dear%20BRIN%2C%0A%0AI%20would%20like%20to%20purchase%20a%20license%20for%20OrSync.%20Please%20provide%20me%20with%20the%20necessary%20details.%0A%0AThank%20you.%0A">
                                        dicka.ariptian.rahayu@brin.go.id
                                    </a>
                                </p>
                            </span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LicenseActivation;
