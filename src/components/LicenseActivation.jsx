import React, { useState, useEffect } from "react";

const LicenseActivation = ({ onActivationSuccess, onSkip = null }) => {
    const [licenseKey, setLicenseKey] = useState("");
    const [isActivating, setIsActivating] = useState(false);
    const [error, setError] = useState("");
    const [deviceFingerprint, setDeviceFingerprint] = useState("");
    const [showAdvanced, setShowAdvanced] = useState(false);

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
            const result = await window.electronAPI.activateLicense(licenseKey);

            if (result.success) {
                onActivationSuccess(result.data);
            } else {
                setError(result.error || "Activation failed");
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
                            <label className="label">
                                <span className="label-text-alt text-error">{error}</span>
                            </label>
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
                                support@orsync.com
                            </span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LicenseActivation;
