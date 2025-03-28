import React, { useEffect } from "react";
import WorldWind from "worldwindjs";

const WorldWindSetup = () => {
    useEffect(() => {
        // Set base URL untuk resource WorldWind
        WorldWind.configuration.baseUrl = "./worldwind/";
        // Inisialisasi WorldWindow dengan canvas id "globeCanvas"
        const wwd = new WorldWind.WorldWindow("globeCanvas");

        // Definisikan layer yang akan ditambahkan
        const layers = [
            new WorldWind.StarFieldLayer(),
            new WorldWind.AtmosphereLayer(),
            new WorldWind.BingAerialWithLabelsLayer(),
            new WorldWind.CompassLayer(),
            new WorldWind.CoordinatesDisplayLayer(wwd),
            new WorldWind.ViewControlsLayer(wwd),
        ];

        // Tambahkan setiap layer ke WorldWindow
        layers.forEach((layer) => wwd.addLayer(layer));
    }, []);

    return <canvas id="globeCanvas">Browser Anda tidak mendukung HTML5 Canvas.</canvas>;
};

export default WorldWindSetup;
