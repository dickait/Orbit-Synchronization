import React from "react";

const SatellitePasses = ({ passes, selectedSatellite, selectedObserver }) => {
    return (
        <div className="max-h-[70vh] overflow-y-auto p-4 ">
            <h2 className="text-lg font-bold mb-2">
                Satellite Passes of {selectedSatellite} for {selectedObserver}
            </h2>
            <table className="w-full border-collapse border border-gray-300 text-xs">
                <thead className="bg-blue-500 text-white sticky top-0">
                    <tr>
                        <th className="p-2 border border-gray-300">Pass</th>
                        <th className="p-2 border border-gray-300">AOS Time (UTC)</th>
                        <th className="p-2 border border-gray-300">Max Elevation</th>
                        <th className="p-2 border border-gray-300">LOS Time (UTC)</th>
                    </tr>
                </thead>
                <tbody>
                    {passes.length === 0 ? (
                        <tr>
                            <td colSpan="4" className="text-center p-4 text-gray-500">
                                No passes available
                            </td>
                        </tr>
                    ) : (
                        passes.map((pass, index) => (
                            <tr key={index} className="hover:bg-gray-100 transition-colors">
                                <td className="p-2 border border-gray-300 text-center">
                                    {index + 1}
                                </td>
                                <td className="p-2 border border-gray-300 text-center">
                                    {
                                        new Date(pass.riseTime)
                                            .toISOString()
                                            .split("T")[1]
                                            .split(".")[0]
                                    }
                                </td>
                                <td className="p-2 border border-gray-300 text-center">
                                    {pass.maxElevation.toFixed(2)}°
                                </td>
                                <td className="p-2 border border-gray-300 text-center">
                                    {
                                        new Date(pass.setTime)
                                            .toISOString()
                                            .split("T")[1]
                                            .split(".")[0]
                                    }
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default SatellitePasses;
