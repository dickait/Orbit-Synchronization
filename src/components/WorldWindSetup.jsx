import React, { useEffect, useRef } from "react";
import WorldWind from "worldwindjs";

const WorldWindSetup = ({ selectedSatellite, orbitPositions, satellitePosition }) => {
  const wwdRef = useRef(null);
  const orbitLayerRef = useRef(null);
  const satelliteLayerRef = useRef(null);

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

    const layers = [
      new WorldWind.StarFieldLayer(),
      new WorldWind.AtmosphereLayer(),
      new WorldWind.BingAerialWithLabelsLayer(),
      new WorldWind.CompassLayer(),
      new WorldWind.CoordinatesDisplayLayer(wwd),
      new WorldWind.ViewControlsLayer(wwd),
    ];
    layers.forEach((layer) => wwd.addLayer(layer));

    const orbitLayer = new WorldWind.RenderableLayer("Satellite Orbit");
    orbitLayerRef.current = orbitLayer;
    wwd.addLayer(orbitLayer);

    const satelliteLayer = new WorldWind.RenderableLayer("Satellite Position");
    satelliteLayerRef.current = satelliteLayer;
    wwd.addLayer(satelliteLayer);

    // Set default view to middle of Indonesia
    wwd.goTo(new WorldWind.Position(-2.5, 118, 20000000));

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
      orbitPath.useSurfaceShapeFor2D = false;

      const pathAttributes = new WorldWind.ShapeAttributes(null);
      pathAttributes.outlineColor = WorldWind.Color.RED;
      pathAttributes.outlineWidth = 2.0;
      orbitPath.attributes = pathAttributes;

      orbitLayer.addRenderable(orbitPath);

      if (positions.length > 0) {
        wwd.goTo(new WorldWind.Position(positions[0].latitude, positions[0].longitude, 20000000));
      }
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

          console.log("🛰️ Placemark clicked:", placemark.label, pos);

          wwdRef.current.goTo(new WorldWind.Position(pos.latitude, pos.longitude, 20000000));
          wwdRef.current.redraw();
        }
      }
    };

    canvas.addEventListener("click", handleClick);

    return () => {
      canvas.removeEventListener("click", handleClick);
    };
  }, []);

  return (
    <canvas id="globeCanvas" style={{ width: "100%", height: "100%", display: "block" }}>
      Browser Anda tidak mendukung HTML5 Canvas.
    </canvas>
  );
};

export default WorldWindSetup;
