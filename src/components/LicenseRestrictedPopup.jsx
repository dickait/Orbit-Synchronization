import React from "react";

const LicenseRestrictedPopup = ({ 
    isVisible, 
    onClose, 
    featureName = "This feature",
    description = "is only available in the licensed version."
}) => {
    const handleBuyLicense = () => {
        onClose();
        // Navigate to About tab for license activation
        const aboutTab = document.querySelector('input[aria-label="About"]');
        if (aboutTab) {
            aboutTab.click();
            const configButton = document.getElementById("config-toggle");
            if (configButton && !configButton.textContent.includes("⬇️")) {
                configButton.click();
            }
        }
    };

    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-base-100 p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
                <div className="text-center">
                    <div className="text-4xl mb-2">🔒</div>
                    <h3 className="text-lg font-bold text-base-content mb-2">Feature Restricted</h3>
                    <p className="text-sm text-base-content mb-3">
                        {featureName} {description}
                    </p>
                    <div className="flex gap-2 justify-center">
                        <button
                            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded text-sm transition-colors"
                            onClick={handleBuyLicense}
                        >
                            Buy License ($10)
                        </button>
                        <button
                            className="btn btn-sm btn-ghost"
                            onClick={onClose}
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LicenseRestrictedPopup;