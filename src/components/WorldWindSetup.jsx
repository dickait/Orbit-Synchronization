import React, { useEffect, useRef } from "react";
import WorldWind from "worldwindjs";

const WorldWindSetup = ({ selectedSatellite, orbitPositions, satellitePosition, selectedObserver, observers }) => {
  const wwdRef = useRef(null);
  const orbitLayerRef = useRef(null);
  const satelliteLayerRef = useRef(null);
  const observerLayerRef = useRef(null);

  // Inisialisasi WorldWind
  useEffect(() => {
    const canvas = document.getElementById("globeCanvas");
    if (!canvas.getContext("webgl")) {
      console.error("WebGL is not supported in this browser.");
      return;
    }

    WorldWind.configuration.baseUrl = "./worldwind/";
    const wwd = new WorldWind.WorldWindow("globeCanvas");
    wwdRef.current = wwd;

    // Atur proyeksi 2D Equirectangular
    const flatGlobe = new WorldWind.Globe2D();
    flatGlobe.projection = new WorldWind.ProjectionEquirectangular();
    wwd.globe = flatGlobe;

    // Tambahkan lapisan yang sesuai untuk 2D
    const layers = [
      new WorldWind.BMNGLayer(), // Blue Marble untuk peta dasar
      new WorldWind.CoordinatesDisplayLayer(wwd),
      new WorldWind.AtmosphereLayer(wwd),
    ];
    layers.forEach((layer) => wwd.addLayer(layer));

    const orbitLayer = new WorldWind.RenderableLayer("Satellite Orbit");
    orbitLayerRef.current = orbitLayer;
    wwd.addLayer(orbitLayer);

    const satelliteLayer = new WorldWind.RenderableLayer("Satellite Position");
    satelliteLayerRef.current = satelliteLayer;
    wwd.addLayer(satelliteLayer);

    const observerLayer = new WorldWind.RenderableLayer("Observer Position");
    observerLayerRef.current = observerLayer;
    wwd.addLayer(observerLayer);

    wwd.navigator.range = 23670000; // 30.000 km dalam meter

    // Set default view ke tengah Indonesia untuk 2D
    wwd.goTo(new WorldWind.Location(1, 118));

    wwd.redraw();
  }, []);

  // Update jalur orbit
  useEffect(() => {
    if (!wwdRef.current || !orbitLayerRef.current) return;

    const orbitLayer = orbitLayerRef.current;
    const wwd = wwdRef.current;

    orbitLayer.removeAllRenderables();

    if (orbitPositions && orbitPositions.length > 0) {
      const positions = orbitPositions.map((pos) => new WorldWind.Position(pos.satelliteLatitude, pos.satelliteLongitude, pos.satelliteAltitude));

      const orbitPath = new WorldWind.Path(positions, null);
      orbitPath.altitudeMode = WorldWind.ABSOLUTE;
      orbitPath.extrude = false;
      orbitPath.useSurfaceShapeFor2D = true;

      const pathAttributes = new WorldWind.ShapeAttributes(null);
      pathAttributes.outlineColor = WorldWind.Color.RED;
      pathAttributes.outlineWidth = 2.0;
      orbitPath.attributes = pathAttributes;

      orbitLayer.addRenderable(orbitPath);
    }

    wwd.redraw();
  }, [selectedSatellite, orbitPositions]);

  // Update posisi satelit
  useEffect(() => {
    if (!satelliteLayerRef.current || !satellitePosition) return;

    const satelliteLayer = satelliteLayerRef.current;
    const wwd = wwdRef.current;

    satelliteLayer.removeAllRenderables();

    if (satellitePosition.satelliteLatitude == null || satellitePosition.satelliteLongitude == null || satellitePosition.satelliteAltitude == null) {
      console.warn("Invalid satellitePosition:", satellitePosition);
      return;
    }

    const position = new WorldWind.Position(satellitePosition.satelliteLatitude, satellitePosition.satelliteLongitude, satellitePosition.satelliteAltitude * 1000);

    const placemarkAttributes = new WorldWind.PlacemarkAttributes(null);
    placemarkAttributes.imageSource = `${WorldWind.configuration.baseUrl}images/LAPAN-A3.png`;
    placemarkAttributes.imageScale = 1.0;

    const placemark = new WorldWind.Placemark(position, null, placemarkAttributes);
    placemark.altitudeMode = WorldWind.ABSOLUTE;
    placemark.label = selectedSatellite || "Satellite";

    satelliteLayer.addRenderable(placemark);
    wwd.redraw();
  }, [satellitePosition, selectedSatellite]);

  // Update posisi observer
  useEffect(() => {
    if (!observerLayerRef.current || !selectedObserver || !observers) return;

    const observerLayer = observerLayerRef.current;
    const wwd = wwdRef.current;

    observerLayer.removeAllRenderables();

    const observer = observers.find((obs) => obs.name === selectedObserver);
    if (!observer || observer.latitude == null || observer.longitude == null) {
      console.warn("Invalid observer data:", observer);
      return;
    }

    const position = new WorldWind.Position(
      observer.latitude,
      observer.longitude,
      observer.altitude || 0 // Default ke 0 jika altitude tidak ada
    );

    const placemarkAttributes = new WorldWind.PlacemarkAttributes(null);
    placemarkAttributes.imageScale = 0.3; // Skala kecil untuk pin
    placemarkAttributes.imageSource = `${WorldWind.configuration.baseUrl}images/pngegg.png`; // Ikon pin

    const placemark = new WorldWind.Placemark(position, null, placemarkAttributes);
    placemark.altitudeMode = WorldWind.CLAMP_TO_GROUND; // Tetap di permukaan
    placemark.label = observer.name || "Observer";

    observerLayer.addRenderable(placemark);
    wwd.redraw();
  }, [selectedObserver, observers]);

  // 🎯 Fokus saat placemark diklik
  useEffect(() => {
    const canvas = document.getElementById("globeCanvas");
    if (!canvas || !wwdRef.current) return;

    const handleClick = (event) => {
      const x = event.clientX;
      const y = event.clientY;

      const pickList = wwdRef.current.pick(wwdRef.current.canvasCoordinates(x, y));
      if (pickList.objects && pickList.objects.length > 0) {
        const pickedObject = pickList.objects.find((obj) => obj.userObject instanceof WorldWind.Placemark);
        if (pickedObject) {
          const placemark = pickedObject.userObject;
          const pos = placemark.position;

          console.log("Placemark clicked:", placemark.label, pos);

          wwdRef.current.goTo(new WorldWind.Location(pos.latitude, pos.longitude));
          wwd.redraw();
        }
      }
    };

    canvas.addEventListener("click", handleClick);

    return () => {
      canvas.removeEventListener("click", handleClick);
    };
  }, []);

  return (
    <div className="flex justify-center items-center h-screen">
      <canvas id="globeCanvas" className="border-2 border-gray-400 shadow-lg" style={{ width: "100%", height: "642px" }}>
        Browser Anda tidak mendukung HTML5 Canvas.
      </canvas>
    </div>
  );
};

export default WorldWindSetup;
