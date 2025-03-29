import React, { useEffect, useRef } from "react";
import WorldWind from "worldwindjs";

const WorldWindSetup = ({ selectedSatellite, orbitPositions, satellitePosition }) => {
    const wwdRef = useRef(null); // Ref untuk menyimpan instance WorldWindow
    const orbitLayerRef = useRef(null); // Ref untuk layer orbit
    const satelliteLayerRef = useRef(null); // Ref untuk layer posisi satelit

    useEffect(() => {
        // Set base URL untuk resource WorldWind
        WorldWind.configuration.baseUrl = "./worldwind/";

        // Inisialisasi WorldWindow dengan canvas id "globeCanvas"
        const wwd = new WorldWind.WorldWindow("globeCanvas");
        wwdRef.current = wwd;

        // Definisikan layer dasar yang akan ditambahkan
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

        // Inisialisasi layer untuk orbit
        const orbitLayer = new WorldWind.RenderableLayer("Satellite Orbit");
        orbitLayerRef.current = orbitLayer;
        wwd.addLayer(orbitLayer);

        // Inisialisasi layer untuk posisi satelit saat ini
        const satelliteLayer = new WorldWind.RenderableLayer("Satellite Position");
        satelliteLayerRef.current = satelliteLayer;
        wwd.addLayer(satelliteLayer);

        // Redraw globe setelah inisialisasi
        wwd.redraw();

        return () => {
            // Cleanup tidak diperlukan secara eksplisit
        };
    }, []); // Hanya dijalankan sekali saat mount

    useEffect(() => {
        if (!wwdRef.current || !orbitLayerRef.current || !satelliteLayerRef.current) return;

        const wwd = wwdRef.current;
        const orbitLayer = orbitLayerRef.current;

        // Bersihkan renderable orbit sebelumnya
        orbitLayer.removeAllRenderables();

        if (orbitPositions && orbitPositions.length > 0) {
            // Buat array posisi untuk Path orbit
            const positions = orbitPositions.map(
                (pos) =>
                    new WorldWind.Position(
                        pos.satelliteLatitude,
                        pos.satelliteLongitude,
                        pos.satelliteAltitude // Altitude dalam meter
                    )
            );

            // Buat Path untuk orbit
            const orbitPath = new WorldWind.Path(positions, null);
            orbitPath.altitudeMode = WorldWind.ABSOLUTE; // Gunakan ABSOLUTE untuk orbit geosentris
            orbitPath.extrude = false;
            orbitPath.useSurfaceShapeFor2D = false;

            // Atur atribut tampilan orbit
            const pathAttributes = new WorldWind.ShapeAttributes(null);
            pathAttributes.outlineColor = WorldWind.Color.RED;
            pathAttributes.outlineWidth = 2.0;
            orbitPath.attributes = pathAttributes;

            // Tambahkan Path ke layer orbit
            orbitLayer.addRenderable(orbitPath);

            // Fokus ke posisi pertama di orbit
            if (positions.length > 0) {
                wwd.goTo(
                    new WorldWind.Position(
                        positions[0].latitude,
                        positions[0].longitude,
                        20000000 // Zoom out lebih jauh untuk melihat orbit penuh
                    )
                );
            }
        }

        wwd.redraw();
    }, [selectedSatellite, orbitPositions]); // Update saat satellite atau orbitPositions berubah

    useEffect(() => {
        if (!satelliteLayerRef.current || !satellitePosition) return;

        const wwd = wwdRef.current;
        const satelliteLayer = satelliteLayerRef.current;

        // Bersihkan posisi satelit sebelumnya
        satelliteLayer.removeAllRenderables();

        // Buat Placemark untuk posisi satelit saat ini dari satellitePosition
        const position = new WorldWind.Position(
            satellitePosition.satelliteLatitude,
            satellitePosition.satelliteLongitude,
            satellitePosition.satelliteAltitude
        );

        const placemarkAttributes = new WorldWind.PlacemarkAttributes(null);
        placemarkAttributes.imageSource = `${WorldWind.configuration.baseUrl}images/LAPAN-A3.png`;
        placemarkAttributes.imageScale = 0.5;

        const placemark = new WorldWind.Placemark(position, null, placemarkAttributes);
        placemark.altitudeMode = WorldWind.RELATIVE_TO_GROUND; // Gunakan RELATIVE_TO_GROUND untuk posisi satelit
        placemark.label = selectedSatellite; // Tampilkan nama satelit sebagai label

        // Tambahkan Placemark ke layer satelit
        satelliteLayer.addRenderable(placemark);

        // Redraw globe untuk memperbarui posisi
        wwd.redraw();
    }, [satellitePosition]); // Update saat satellitePosition berubah

    return (
        <canvas id="globeCanvas" style={{ width: "100%", height: "100%" }}>
            Browser Anda tidak mendukung HTML5 Canvas.
        </canvas>
    );
};

export default WorldWindSetup;
