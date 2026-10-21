import React, { useState } from 'react';
import QRCode from 'react-qr-code';
import { Search, MapPin, Download } from 'lucide-react';
import api from '../utils/api';

const TreeDashboard = () => {

  const [searchQuery, setSearchQuery] = useState('');
  const [treeData, setTreeData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchTreeByQR = async (e) => {

    e.preventDefault();

    if (!searchQuery.trim()) return;

    setLoading(true);
    setError('');
    setTreeData(null);

    try {

      const { data } = await api.get(`/trees/${searchQuery}`);

      setTreeData(data);

    } catch {

      setError('Tree not found. Please check the QR / Tree ID.');

    } finally {

      setLoading(false);

    }

  };

  const downloadQR = () => {

    const svg = document.getElementById("qrCode");

    const svgData = new XMLSerializer().serializeToString(svg);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const img = new Image();

    img.onload = function () {

      canvas.width = img.width;
      canvas.height = img.height;

      ctx.drawImage(img, 0, 0);

      const pngFile = canvas.toDataURL("image/png");

      const downloadLink = document.createElement("a");

      downloadLink.download = `tree-${treeData.qrCodeId}.png`;

      downloadLink.href = pngFile;

      downloadLink.click();

    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);

  };

  return (

    <div className="max-w-4xl mx-auto py-8">

      {/* SEARCH */}

      <div className="mb-8 p-6 bg-white rounded-2xl shadow-sm border">

        <h2 className="text-xl font-bold mb-4">

          Tree Search & QR Generator

        </h2>

        <form onSubmit={fetchTreeByQR} className="flex gap-4">

          <input
            type="text"
            placeholder="Enter Tree QR Code ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl border"
          />

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-green-700 text-white rounded-xl flex items-center"
          >

            {loading ? (

              "Searching..."

            ) : (

              <>
                <Search className="w-5 h-5 mr-2" />
                Search
              </>

            )}

          </button>

        </form>

        {error && (

          <p className="text-red-500 mt-3 text-sm">

            {error}

          </p>

        )}

      </div>

      {/* TREE RESULT */}

      {treeData && (

        <motion.div

          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}

          className="bg-white rounded-2xl shadow-sm border p-8 grid grid-cols-1 md:grid-cols-2 gap-8"

        >

          <div>

            <h3 className="text-2xl font-bold mb-2">

              {treeData.species}

            </h3>

            <div className="space-y-3 text-gray-700">

              <p className="flex items-center">

                <MapPin className="w-4 h-4 mr-2" />

                {treeData.locationType}

              </p>

              <p>

                <strong>Status:</strong> {treeData.status}

              </p>

              <p>

                <strong>Planted on:</strong>{" "}

                {treeData.plantationDate
                  ? new Date(treeData.plantationDate).toLocaleDateString()
                  : "Unknown"}

              </p>

              <p>

                <strong>Planted by:</strong>{" "}

                {treeData.plantedBy?.name || "Unknown"}

              </p>

              <p className="text-xs bg-gray-100 p-2 rounded-lg font-mono break-all">

                ID: {treeData.qrCodeId}

              </p>

            </div>

          </div>

          {/* QR */}

          <div className="flex flex-col items-center justify-center">

            <div className="bg-white p-4 border rounded-xl mb-4">

              <QRCode
                id="qrCode"
                value={treeData.qrCodeId}
                size={150}
              />

            </div>

            <p className="text-sm text-gray-500 mb-4">

              Scan to report condition

            </p>

            <button
              onClick={downloadQR}
              className="flex items-center text-sm font-medium text-green-700"
            >

              <Download className="w-4 h-4 mr-1" />

              Download QR Tag

            </button>

          </div>

        </motion.div>

      )}

    </div>

  );

};

export default TreeDashboard;
