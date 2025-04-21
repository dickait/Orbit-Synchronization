import React, { useEffect, useRef } from "react";
import WorldWind from "worldwindjs";

const WorldWindSetup = ({ selectedSatellite, orbitPositions, satellitePosition, selectedObserver, observers }) => {
  const wwdRef = useRef(null);
  const orbitLayerRef = useRef(null);
  const satelliteLayerRef = useRef(null);
  const observerLayerRef = useRef(null);
  const coverageLayerRef = useRef(null);

  // Fungsi untuk menghitung jarak busur
  function fungsi_busur(altitudeKm) {
    const Re = 6371; // Radius Bumi dalam km
    const h = altitudeKm; // Ketinggian satelit dalam km
    const cosTheta = Re / (Re + h);
    const theta = Math.acos(cosTheta); // Sudut pusat dalam radian
    const busurKm = Re * theta; // Jarak busur dalam km
    return busurKm;
  }

  // Fungsi untuk menghitung jarak garis lurus (slant range) - dipertahankan untuk fleksibilitas
  function fungsi_slant(altitudeKm) {
    const Re = 6371; // Radius Bumi dalam km
    const h = altitudeKm; // Ketinggian satelit dalam km
    const slantKm = Math.sqrt(Math.pow(Re + h, 2) - Math.pow(Re, 2)); // Jarak garis lurus dalam km
    return slantKm;
  }

  // Fungsi untuk menghitung koordinat lingkaran geodesik
  function geodesicCircleCoords(center, radiusKm, nPoints = 361) {
    const earthRadius = 6371;
    const angles = Array.from({ length: nPoints }, (_, i) => (i * 360) / (nPoints - 1));
    const circleCoords = [];

    const lat1 = (center.latitude * Math.PI) / 180;
    const lon1 = (center.longitude * Math.PI) / 180;
    const d = radiusKm / earthRadius;

    angles.forEach((bearing) => {
      const bearingRad = (bearing * Math.PI) / 180;
      const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearingRad));
      const lon2 = lon1 + Math.atan2(Math.sin(bearingRad) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
      const latDeg = (lat2 * 180) / Math.PI;
      const lonDeg = (((lon2 * 180) / Math.PI + 540) % 360) - 180;
      circleCoords.push({ longitude: lonDeg, latitude: latDeg });
    });

    return circleCoords;
  }

  // Fungsi untuk menghitung jarak geodesik (approksimasi Haversine)
  function calculateGeodesicDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius Bumi dalam km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Jarak dalam km
    return distance;
  }

  // Inisialisasi WorldWind
  useEffect(() => {
    const canvas = document.getElementById("globeCanvas");
    if (!canvas) {
      console.error("Canvas with id 'globeCanvas' not found.");
      return;
    }
    if (!canvas.getContext("webgl")) {
      console.error("WebGL is not supported in this browser.");
      return;
    }

    console.log("Initializing WorldWind...");

    WorldWind.configuration.baseUrl = "./worldwind/";
    const wwd = new WorldWind.WorldWindow("globeCanvas");
    wwdRef.current = wwd;

    // Navigasi dan gesture diaktifkan (sesuai kode terbaru Anda)
    // wwd.navigator.enabled = false;
    // if (wwd.gestureRecognizers) {
    //   wwd.gestureRecognizers.forEach((recognizer) => {
    //     recognizer.enabled = false;
    //     console.log("Disabled gesture recognizer:", recognizer);
    //   });
    // } else {
    //   console.warn("No gesture recognizers found on WorldWind instance.");
    // }

    const flatGlobe = new WorldWind.Globe2D();
    flatGlobe.projection = new WorldWind.ProjectionEquirectangular();
    wwd.globe = flatGlobe;

    const layers = [new WorldWind.BMNGLayer(), new WorldWind.CoordinatesDisplayLayer(wwd), new WorldWind.AtmosphereLayer(wwd)];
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

    const coverageLayer = new WorldWind.RenderableLayer("Satellite Coverage");
    coverageLayerRef.current = coverageLayer;
    wwd.addLayer(coverageLayer);

    wwd.navigator.range = 23700000;
    wwd.goTo(new WorldWind.Location(1, 118));

    wwd.redraw();
    console.log("WorldWind initialized successfully.");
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
      console.log("Orbit path updated with", positions.length, "positions.");
    } else {
      console.log("No orbit positions to render.");
    }

    wwd.redraw();
  }, [selectedSatellite, orbitPositions]);

  // Update posisi satelit dan lingkaran coverage
  useEffect(() => {
    if (!satelliteLayerRef.current || !coverageLayerRef.current || !satellitePosition) return;

    const satelliteLayer = satelliteLayerRef.current;
    const coverageLayer = coverageLayerRef.current;
    const wwd = wwdRef.current;

    // Update posisi satelit
    satelliteLayer.removeAllRenderables();
    if (satellitePosition.satelliteLatitude == null || satellitePosition.satelliteLongitude == null || satellitePosition.satelliteAltitude == null) {
      console.warn("Invalid satellitePosition:", satellitePosition);
      return;
    }

    const position = new WorldWind.Position(satellitePosition.satelliteLatitude, satellitePosition.satelliteLongitude, satellitePosition.satelliteAltitude);

    const placemarkAttributes = new WorldWind.PlacemarkAttributes(null);
    placemarkAttributes.imageSource = `${WorldWind.configuration.baseUrl}images/LAPAN-A3.png`;
    placemarkAttributes.imageScale = 1.0;

    const placemark = new WorldWind.Placemark(position, null, placemarkAttributes);
    placemark.altitudeMode = WorldWind.ABSOLUTE;
    placemark.label = selectedSatellite || "Satellite";

    satelliteLayer.addRenderable(placemark);

    // Update lingkaran coverage menggunakan jarak busur
    coverageLayer.removeAllRenderables();
    const center = {
      latitude: satellitePosition.satelliteLatitude,
      longitude: satellitePosition.satelliteLongitude,
    };
    const altitudeKm = satellitePosition.satelliteAltitude; // Konversi dari meter ke km
    const radiusKm = fungsi_busur(altitudeKm); // Jarak busur
    const circleCoords = geodesicCircleCoords(center, radiusKm);

    // Konversi ke WorldWind.Location untuk SurfacePolygon
    const boundaryLocations = circleCoords.map((coord) => new WorldWind.Location(coord.latitude, coord.longitude));

    const polygon = new WorldWind.SurfacePolygon(boundaryLocations, null);
    const polygonAttributes = new WorldWind.ShapeAttributes(null);
    polygonAttributes.interiorColor = new WorldWind.Color(0, 1, 0, 0.3); // Hijau transparan
    polygonAttributes.outlineColor = WorldWind.Color.BLUE;
    polygonAttributes.outlineWidth = 2.0;
    polygon.attributes = polygonAttributes;

    coverageLayer.addRenderable(polygon);
    console.log("Satellite coverage updated with center:", center, "altitude:", altitudeKm, "radius:", radiusKm);

    // Verifikasi jarak ke observer untuk AOS
    if (selectedObserver && observers) {
      const observer = observers.find((obs) => obs.name === selectedObserver);
      if (observer && observer.latitude != null && observer.longitude != null) {
        const distanceToObserver = calculateGeodesicDistance(center.latitude, center.longitude, observer.latitude, observer.longitude);
        console.log("Geodesic distance from satellite to observer:", distanceToObserver, "km", "(should be close to radius:", radiusKm, "km at AOS)");
      }
    }

    wwd.redraw();
  }, [satellitePosition, selectedSatellite, selectedObserver, observers]);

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

    const position = new WorldWind.Position(observer.latitude, observer.longitude, observer.altitude || 0);

    const placemarkAttributes = new WorldWind.PlacemarkAttributes(null);
    placemarkAttributes.imageScale = 0.3;
    placemarkAttributes.imageSource = `${WorldWind.configuration.baseUrl}images/pngegg.png`;

    const placemark = new WorldWind.Placemark(position, null, placemarkAttributes);
    placemark.altitudeMode = WorldWind.CLAMP_TO_GROUND;
    placemark.label = observer.name || "Observer";

    observerLayer.addRenderable(placemark);
    wwd.redraw();
    console.log("Observer position updated:", observer.name, position);
  }, [selectedObserver, observers]);

  return (
    <div className="flex justify-center items-center h-screen mt-[1px]">
      <canvas id="globeCanvas" className="border-2 border-gray-400 shadow-lg" style={{ width: "100%", height: "693px" }}>
        Browser Anda tidak mendukung HTML5 Canvas.
      </canvas>
    </div>
  );
};

export default WorldWindSetup;
