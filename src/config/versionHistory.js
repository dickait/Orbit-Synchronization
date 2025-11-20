export const versionHistory = [
    {
        version: "v25.0.1",
        current: true,
        changes: [
            "Extended Azimuth with offset until 450°",
            "Not extended Azimuth if LOS 90°",
            "Display refresh icon in Top Navigation Bar",
            "Fixed missing imports in several components",
            "Add grid layout in Antenna Manager's Manual Control section",
            "Pan map horizontally only in Satellite Ground Track view",
            "Add Park button in Antenna Manager",
        ],
    },
    {
        version: "v25.0.0",
        current: false,
        changes: [
            "Initial public release",
            "Basic tracking functionality",
            "Observer, satellite, and antenna management",
            "TLE age warning",
            "Update TLE from source automatically",
            "Find satellite pass for observer",
            "Audio alert for Pre-pass, AOS, and LOS",
            "Move antenna for Pre-pass before AOS",
            "Move antenna to a specific azimuth/elevation manually",
        ],
    },
];
