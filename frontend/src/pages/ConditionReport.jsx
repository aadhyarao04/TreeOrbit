import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Camera, Loader, ShieldCheck, TreePine } from 'lucide-react';
import api, { uploadImage } from '../utils/api';
import { parseTreeQrValue } from '../utils/treeQr';

const conditionOptions = [
  { value: 'Healthy', description: 'Growing well with healthy leaves' },
  { value: 'Needs Water', description: 'Dry soil or drooping leaves' },
  { value: 'Damaged', description: 'Broken branches, disease, or a damaged guard' },
  { value: 'Dead', description: 'No signs of life' },
];

const ConditionReport = () => {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const navigate = useNavigate();
  const [qrCodeId, setQrCodeId] = useState(initialId);
  const [tree, setTree] = useState(null);
  const [status, setStatus] = useState('Healthy');
  const [comment, setComment] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const previewUrl = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : ''),
    [photoFile]
  );

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const findTree = useCallback(async (id) => {
    if (!id.trim()) return;
    setSearching(true);
    setError('');
    setSuccess('');
    setTree(null);
    try {
      const { data } = await api.get(`/trees/${encodeURIComponent(id.trim())}`);
      setTree(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not find that tree.');
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!scanning) return undefined;

    let disposed = false;
    let scanner;
    const startScanner = async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (disposed) return;
        scanner = new Html5Qrcode('tree-qr-reader');
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            if (disposed) return;
            const scannedId = parseTreeQrValue(decodedText);
            if (!scannedId) {
              setError('The QR code does not contain a valid TreeOrbit tree ID.');
              setScanning(false);
              return;
            }
            setQrCodeId(scannedId);
            setScanning(false);
            void findTree(scannedId);
          },
          () => {}
        );
        if (disposed && scanner.isScanning) await scanner.stop();
      } catch (scanError) {
        if (!disposed) {
          setError(scanError.message || 'Could not start the camera. Check camera permissions and try again.');
          setScanning(false);
        }
      }
    };

    void startScanner();
    return () => {
      disposed = true;
      if (scanner?.isScanning) {
        scanner.stop().catch((stopError) => {
          console.error('Could not stop the QR scanner cleanly:', stopError);
        });
      }
    };
  }, [scanning, findTree]);

  useEffect(() => {
    if (initialId) findTree(initialId);
  }, [initialId, findTree]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!tree || !photoFile) {
      setError('Choose a tree and attach a photo before submitting.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photoFile.type)) {
      setError('Choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (photoFile.size > 5 * 1024 * 1024) {
      setError('Image must not exceed 5 MB.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const photoUrl = await uploadImage(photoFile);
      const { data } = await api.post(`/trees/${encodeURIComponent(tree.qrCodeId)}/reports`, {
        status,
        comment,
        photoUrl,
      });
      setSuccess(
        data.notificationWarning
          ? `Report submitted for municipal review. ${data.notificationWarning}`
          : 'Report submitted for municipal review. The tree status will change after it is verified.'
      );
      setPhotoFile(null);
      setComment('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Report submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900">Report a Tree Condition</h1>
          <p className="mt-2 text-gray-600">Submit an observation and photo for officer review.</p>
        </header>

        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm md:p-10">
          {error && (
            <p role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              {success}
            </p>
          )}

          {!tree ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                findTree(qrCodeId);
              }}
              className="mx-auto max-w-md space-y-4 py-8"
            >
              <label htmlFor="tree-id" className="block font-semibold text-gray-800">
                Tree ID or QR code
              </label>
              <input
                id="tree-id"
                required
                value={qrCodeId}
                onChange={(event) => setQrCodeId(event.target.value)}
                placeholder="Enter a tree ID"
                className="w-full rounded-xl border border-gray-300 px-4 py-3"
              />
              <button
                type="submit"
                disabled={searching}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-4 py-3 font-semibold text-white disabled:opacity-60"
              >
                {searching && <Loader className="h-5 w-5 animate-spin" />}
                {searching ? 'Searchingâ€¦' : 'Find tree'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setScanning((current) => !current);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-green-800 px-4 py-3 font-semibold text-green-800"
              >
                <Camera className="h-5 w-5" />
                {scanning ? 'Stop scanning' : 'Scan QR code'}
              </button>
              {scanning && (
                <div id="tree-qr-reader" aria-label="Camera QR scanner" className="overflow-hidden rounded-xl" />
              )}
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-7">
              <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-4">
                <TreePine className="h-8 w-8 text-green-800" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900">{tree.species}</p>
                  <p className="font-mono text-sm text-gray-600">ID: {tree.qrCodeId}</p>
                </div>
                <button type="button" onClick={() => setTree(null)} className="text-sm font-semibold text-green-800 underline">
                  Change
                </button>
              </div>

              <div>
                <label htmlFor="condition-photo" className="mb-2 block font-semibold text-gray-900">
                  Photo (JPEG, PNG, or WebP; max 5 MB)
                </label>
                <input
                  id="condition-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  onChange={(event) => setPhotoFile(event.target.files?.[0] || null)}
                  className="block w-full rounded-xl border border-gray-300 p-3"
                />
                {previewUrl && (
                  <img src={previewUrl} alt="Selected tree condition" className="mt-4 max-h-72 rounded-xl object-contain" />
                )}
              </div>

              <fieldset>
                <legend className="mb-3 font-semibold text-gray-900">Observed condition</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {conditionOptions.map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${
                        status === option.value ? 'border-green-700 bg-green-50' : 'border-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="condition"
                        value={option.value}
                        checked={status === option.value}
                        onChange={() => setStatus(option.value)}
                      />
                      <span>
                        <span className="block font-semibold text-gray-900">{option.value}</span>
                        <span className="mt-1 block text-sm text-gray-600">{option.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="report-comment" className="mb-2 block font-semibold text-gray-900">
                  Notes (optional)
                </label>
                <textarea
                  id="report-comment"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  maxLength={1000}
                  rows={4}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !photoFile}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-4 py-4 text-lg font-bold text-white disabled:opacity-60"
              >
                {loading ? <Loader className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
                {loading ? 'Submittingâ€¦' : 'Submit for review'}
              </button>
            </form>
          )}

          <button type="button" onClick={() => navigate('/map')} className="mt-6 text-sm font-medium text-green-800 underline">
            Return to tree map
          </button>
        </section>
      </div>
    </div>
  );
};

export default ConditionReport;
