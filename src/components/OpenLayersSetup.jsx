import React, { useEffect, useRef } from "react";
import Map from "ol/Map.js";
import View from "ol/View.js";
import TileLayer from "ol/layer/Tile.js";
import OGCMapTile from "ol/source/OGCMapTile.js";
import VectorLayer from "ol/layer/Vector.js";
import VectorSource from "ol/source/Vector.js";
import Feature from "ol/Feature.js";
import Point from "ol/geom/Point.js";
import LineString from "ol/geom/LineString.js";
import { fromLonLat } from "ol/proj.js";
import Style from "ol/style/Style.js";
import Icon from "ol/style/Icon.js";
import Stroke from "ol/style/Stroke.js";

const OpenLayersSetup = ({ selectedSatellite, orbitPositions, satellitePosition }) => {
  const mapRef = useRef(null);
  const satelliteLayerRef = useRef(null);
  const orbitLayerRef = useRef(null);

  // Inisialisasi peta dengan OGCMapTile layer dari BlueMarble
  useEffect(() => {
    const ogcMapTileLayer = new TileLayer({
      source: new OGCMapTile({
        url: "https://maps.gnosis.earth/ogcapi/collections/blueMarble/map/tiles/WebMercatorQuad",
      }),
    });

    const map = new Map({
      target: "map",
      layers: [ogcMapTileLayer],
      view: new View({
        center: fromLonLat([0, 0]),
        zoom: 1,
      }),
    });

    // Inisialisasi vector layers untuk plotting orbit dan posisi satelit
    const satelliteSource = new VectorSource();
    const orbitSource = new VectorSource();

    const satelliteLayer = new VectorLayer({
      source: satelliteSource,
    });
    const orbitLayer = new VectorLayer({
      source: orbitSource,
    });

    map.addLayer(orbitLayer);
    map.addLayer(satelliteLayer);

    satelliteLayerRef.current = satelliteLayer;
    orbitLayerRef.current = orbitLayer;
    mapRef.current = map;

    return () => {
      map.setTarget(null); // Membersihkan instansi map saat komponen di-unmount
    };
  }, []);

  // Update lintasan orbit
  useEffect(() => {
    const orbitLayer = orbitLayerRef.current;
    if (!orbitLayer) return;

    const source = orbitLayer.getSource();
    source.clear();

    if (orbitPositions && orbitPositions.length > 0) {
      // Konversi koordinat dari [longitude, latitude] ke EPSG:3857 menggunakan fromLonLat
      const coordinates = orbitPositions.map((pos) => fromLonLat([pos.satelliteLongitude, pos.satelliteLatitude]));

      const orbitFeature = new Feature({
        geometry: new LineString(coordinates),
      });

      orbitFeature.setStyle(
        new Style({
          stroke: new Stroke({
            color: "red",
            width: 2,
          }),
        })
      );

      source.addFeature(orbitFeature);

      // Pusatkan view pada posisi orbit pertama
      if (coordinates.length > 0) {
        mapRef.current.getView().setCenter(coordinates[0]);
        mapRef.current.getView().setZoom(4);
      }
    }
  }, [orbitPositions]);

  // Update posisi satelit
  useEffect(() => {
    const satelliteLayer = satelliteLayerRef.current;
    if (!satelliteLayer || !satellitePosition) return;

    const source = satelliteLayer.getSource();
    source.clear();

    if (satellitePosition.satelliteLatitude == null || satellitePosition.satelliteLongitude == null) {
      console.warn("Invalid satellitePosition:", satellitePosition);
      return;
    }

    // Konversi koordinat posisi satelit ke EPSG:3857
    const position = fromLonLat([satellitePosition.satelliteLongitude, satellitePosition.satelliteLatitude]);

    const satelliteFeature = new Feature({
      geometry: new Point(position),
      name: selectedSatellite || "Satellite",
    });

    satelliteFeature.setStyle(
      new Style({
        image: new Icon({
          src: "/images/LAPAN-A3.png", // Pastikan file gambar ada di folder public
          scale: 0.5,
        }),
      })
    );

    source.addFeature(satelliteFeature);
  }, [satellitePosition, selectedSatellite]);

  // Menangani event klik pada marker satelit
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (event) => {
      const pixel = map.getEventPixel(event);
      const feature = map.forEachFeatureAtPixel(pixel, (feat) => feat);

      if (feature && feature.get("name")) {
        const coordinates = feature.getGeometry().getCoordinates();
        console.log("🛰️ Marker clicked:", feature.get("name"), coordinates);
        map.getView().setCenter(coordinates);
        map.getView().setZoom(6);
      }
    };

    map.on("click", handleClick);

    return () => {
      map.un("click", handleClick);
    };
  }, []);

  return <div id="map" style={{ width: "100%", height: "100%" }} />;
};

export default OpenLayersSetup;
