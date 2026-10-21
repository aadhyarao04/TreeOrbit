import React, { useState } from 'react';
import { TreePine, MapPin, Camera, UploadCloud, Loader, AlertCircle } from 'lucide-react';
import api, { uploadImage } from '../utils/api';
import { useNavigate } from 'react-router-dom';

const TreeRegistration = () => {

  const [species,setSpecies] = useState('');
  const [locationType,setLocationType] = useState('roadside');
  const [plantationDate,setPlantationDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const [coords,setCoords] = useState({
    latitude:'',
    longitude:''
  });

  const [useManual,setUseManual] = useState(false);

  const [photoFile,setPhotoFile] = useState(null);

  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const [success,setSuccess] = useState('');

  const navigate = useNavigate();

  /* GPS LOCATION */

  const getGPSLocation = () => {

    if(!navigator.geolocation){
      setError("Geolocation not supported");
      return;
    }

    setError("Fetching location...");

    navigator.geolocation.getCurrentPosition(

      (position)=>{

        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setCoords({
          latitude,
          longitude
        });

        setError("");

      },

      (err)=>{

        if(err.code === 1){
          setError("Location permission denied");
        }
        else{
          setError("Unable to retrieve location");
        }

      },

      {
        enableHighAccuracy:true,
        timeout:15000
      }

    );

  };

  /* SUBMIT FORM */

  const handleSubmit = async (e)=>{

    e.preventDefault();

    if(coords.latitude === '' || coords.longitude === ''){
      setError("Latitude and Longitude are required.");
      return;
    }
    if (!photoFile) {
      setError("Please choose a tree photo before submitting.");
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photoFile.type)
      || photoFile.size > 5 * 1024 * 1024) {
      setError("Choose a JPEG, PNG, or WebP image no larger than 5 MB.");
      return;
    }

    setLoading(true);
    setError("");

    try{

      const photoUrl = await uploadImage(photoFile);
      const {data} = await api.post("/trees",{

        species,
        plantationDate,
        latitude:coords.latitude,
        longitude:coords.longitude,
        locationType,
        photoUrl

      });

      setSuccess(`Tree registered successfully! QR ID: ${data.qrCodeId}`);

      setTimeout(()=>navigate("/"),3000);

    }
    catch(err){

      setError(
        err.response?.data?.message ||
        "Failed to register tree"
      );

    }
    finally{

      setLoading(false);

    }

  };

  return (

    <div className="max-w-3xl mx-auto p-4 md:p-8">

      <motion.div
        initial={{opacity:0,y:10}}
        animate={{opacity:1,y:0}}
        className="bg-white rounded-2xl shadow-sm border border-brand-200 p-6 md:p-8"
      >

        {/* HEADER */}

        <div className="flex items-center space-x-3 mb-8 border-b border-brand-100 pb-6">

          <div className="w-10 h-10 bg-brand-900 rounded-xl flex items-center justify-center">
            <TreePine className="text-white w-5 h-5"/>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-brand-900">
              Register New Tree
            </h2>

            <p className="text-brand-500 text-sm">
              Add a sapling to the municipal monitoring registry
            </p>
          </div>

        </div>

        {/* ERROR */}

        {error && (

          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100 flex items-start">

            <AlertCircle className="w-5 h-5 mr-2 shrink-0"/>

            <span>{error}</span>

          </div>

        )}

        {/* SUCCESS */}

        {success && (

          <div className="bg-green-50 text-green-700 p-4 rounded-xl text-sm mb-6 border border-green-200 font-medium">

            {success}

          </div>

        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* SPECIES + DATE */}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <div>

              <label className="block text-sm font-medium text-brand-700 mb-2">
                Tree Species
              </label>

              <input
                type="text"
                required
                className="w-full px-4 py-3 rounded-xl border border-brand-200"
                value={species}
                onChange={(e)=>setSpecies(e.target.value)}
                placeholder="e.g., Neem, Banyan"
              />

            </div>

            <div>

              <label className="block text-sm font-medium text-brand-700 mb-2">
                Plantation Date
              </label>

              <input
                type="date"
                required
                className="w-full px-4 py-3 rounded-xl border border-brand-200"
                value={plantationDate}
                onChange={(e)=>setPlantationDate(e.target.value)}
              />

            </div>

          </div>

          {/* LOCATION TYPE */}

          <div>

            <label className="block text-sm font-medium text-brand-700 mb-2">
              Location Type
            </label>

            <select
              value={locationType}
              onChange={(e)=>setLocationType(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-brand-200"
            >

              <option value="roadside">Roadside</option>
              <option value="government land">Government Land</option>
              <option value="forest">Forest Area</option>
              <option value="private">Private Property</option>

            </select>

          </div>

          {/* LOCATION OPTION */}

          <div className="space-y-4">

            <label className="block text-sm font-medium text-brand-700">
              Location
            </label>

            <div className="flex gap-4">

              <button
                type="button"
                onClick={()=>{
                  setUseManual(false);
                  getGPSLocation();
                }}
                className="flex items-center gap-2 px-4 py-2 bg-green-700 text-white rounded-lg"
              >

                <MapPin size={16}/>
                Use My Location

              </button>

              <button
                type="button"
                onClick={()=>setUseManual(true)}
                className="px-4 py-2 border rounded-lg"
              >

                Enter Coordinates Manually

              </button>

            </div>

            {/* MANUAL INPUT */}

            {useManual && (

              <div className="grid grid-cols-2 gap-4">

                <input
                  type="number"
                  step="any"
                  placeholder="Latitude"
                  className="px-4 py-3 rounded-xl border border-brand-200"
                  value={coords.latitude}
                  onChange={(e)=>
                    setCoords({...coords,latitude:e.target.value})
                  }
                />

                <input
                  type="number"
                  step="any"
                  placeholder="Longitude"
                  className="px-4 py-3 rounded-xl border border-brand-200"
                  value={coords.longitude}
                  onChange={(e)=>
                    setCoords({...coords,longitude:e.target.value})
                  }
                />

              </div>

            )}

            {/* SHOW DETECTED LOCATION */}

            {!useManual && coords.latitude && (

              <div className="text-sm text-green-700">

                Location captured:
                <br/>

                {coords.latitude}, {coords.longitude}

              </div>

            )}

          </div>

          {/* PHOTO */}

          <div>
            <label htmlFor="tree-photo" className="block text-sm font-medium text-brand-700 mb-2">
              Initial Photo (JPEG, PNG, or WebP; max 5 MB)
            </label>
            <input
              id="tree-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(event) => setPhotoFile(event.target.files?.[0] || null)}
              className="w-full rounded-xl border border-brand-200 p-3"
            />
            {photoFile && (
              <p className="mt-2 text-sm text-brand-700">
                <Camera className="mr-1 inline h-4 w-4" />
                {photoFile.name}
              </p>
            )}
          </div>

          {/* SUBMIT */}

          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3 bg-brand-900 text-white rounded-xl flex items-center justify-center"
          >

            {loading ? (

              <Loader className="animate-spin"/>

            ) : (

              <>
                <UploadCloud className="mr-2"/>
                Submit Registration
              </>

            )}

          </button>

        </form>

      </motion.div>

    </div>

  );

};

export default TreeRegistration;
