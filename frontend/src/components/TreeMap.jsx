import React, { useState, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { Loader } from 'lucide-react';

const containerStyle = {
  width: '100%',
  height: '100%'
};

const center = {
  lat: 20.5937,
  lng: 78.9629
};

const TreeMap = ({ trees = [], onTreeClick }) => {
  const [selectedTree, setSelectedTree] = useState(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  });

  const onLoad = useCallback(function callback(loadedMap) {
    // Auto-fit bounds if we have trees
    if (trees.length > 0 && loadedMap) {
      const bounds = new window.google.maps.LatLngBounds();
      let hasValidCoords = false;
      trees.forEach(tree => {
        if (Number.isFinite(tree.locationCoords?.latitude)
          && Number.isFinite(tree.locationCoords?.longitude)) {
          bounds.extend({ lat: tree.locationCoords.latitude, lng: tree.locationCoords.longitude });
          hasValidCoords = true;
        }
      });
      if (hasValidCoords) {
        loadedMap.fitBounds(bounds);
      }
    }
  }, [trees]);

  const getMarkerColor = (status) => {
    switch (status) {
      case 'Healthy': return 'http://maps.google.com/mapfiles/ms/icons/green-dot.png';
      case 'Needs Water': return 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png';
      case 'Damaged': return 'http://maps.google.com/mapfiles/ms/icons/orange-dot.png';
      case 'Dead': return 'http://maps.google.com/mapfiles/ms/icons/red-dot.png';
      default: return 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png';
    }
  };

  if (loadError) return <div className="flex h-full items-center justify-center p-12 text-red-500 font-medium bg-gray-50">Error loading maps. Please verify your VITE_GOOGLE_MAPS_API_KEY in frontend/.env</div>;
  if (!isLoaded) return <div className="flex h-full items-center justify-center bg-gray-50"><Loader className="w-8 h-8 animate-spin text-[#2E7D32]" /></div>;

  return (
    <div className="w-full h-full">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={12}
        onLoad={onLoad}
        options={{
          disableDefaultUI: false,
          zoomControl: true,
          styles: [
            { elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
            { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#f5f5f5" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#e0e0e0" }] },
            { featureType: "parks", elementType: "geometry", stylers: [{ color: "#dcedc8" }] }
          ]
        }}
      >
        {trees.map(tree => {
          if (!Number.isFinite(tree.locationCoords?.latitude)
            || !Number.isFinite(tree.locationCoords?.longitude)) return null;
          return (
            <Marker
              key={tree._id}
              position={{ lat: tree.locationCoords.latitude, lng: tree.locationCoords.longitude }}
              icon={getMarkerColor(tree.status)}
              onClick={() => {
                setSelectedTree(tree);
                if (onTreeClick) onTreeClick(tree);
              }}
            />
          );
        })}

        {selectedTree && !onTreeClick && (
          <InfoWindow
            position={{ lat: selectedTree.locationCoords.latitude, lng: selectedTree.locationCoords.longitude }}
            onCloseClick={() => setSelectedTree(null)}
          >
            <div className="p-2 max-w-xs text-gray-900">
              <h3 className="font-bold text-lg mb-1">{selectedTree.species}</h3>
              <p className="text-sm text-gray-600 mb-1">Status: <span className="font-semibold text-gray-900">{selectedTree.status}</span></p>
              <p className="text-xs text-gray-500 mb-2">QR: {selectedTree.qrCodeId}</p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
};

export default TreeMap;
