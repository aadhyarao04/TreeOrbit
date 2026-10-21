import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { TreePine, ArrowRight, Loader, Leaf, MapPin } from 'lucide-react';

const Register = () => {

  const [name,setName] = useState('');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [street,setStreet] = useState('');
  const [city,setCity] = useState('');
  const [state,setState] = useState('');
  const [pincode,setPincode] = useState('');

  const [coords,setCoords] = useState({
    latitude:'',
    longitude:''
  });

  const [error,setError] = useState('');
  const [loading,setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  /* GET USER LOCATION */

  const getLocation = () => {

    if(!navigator.geolocation){
      setError("Geolocation not supported");
      return;
    }

    navigator.geolocation.getCurrentPosition(

      (position)=>{

        setCoords({
          latitude:position.coords.latitude,
          longitude:position.coords.longitude
        });

      },

      ()=>{
        setError("Please allow location access");
      }

    );

  };

  /* SUBMIT FORM */

  const handleSubmit = async(e)=>{

    e.preventDefault();

    setError('');
    setLoading(true);

    try{

      await register(
        name,
        email,
        password,
        street,
        city,
        state,
        pincode,
        coords.latitude,
        coords.longitude
      );

      navigate('/');

    }
    catch(err){

      setError(
        err.response?.data?.message ||
        "Registration failed"
      );

    }
    finally{

      setLoading(false);

    }

  };

  return (

    <div className="min-h-screen flex bg-white">

      {/* LEFT SIDE */}

      <div className="hidden lg:flex lg:w-1/2 bg-[#2E7D32] text-white flex-col justify-center items-center p-12 relative overflow-hidden">

        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent z-0"></div>

        <Leaf size={56} className="absolute top-32 left-32 text-[#81C784]/20 transform -rotate-12" />
        <Leaf size={40} className="absolute bottom-20 right-32 text-[#81C784]/30 transform rotate-45" />

        <div className="relative z-10 text-center max-w-lg">

          <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-8 backdrop-blur-sm border border-white/20">
            <TreePine size={48}/>
          </div>

          <h1 className="text-4xl font-bold mb-6 tracking-tight">
            Join TreeOrbit
          </h1>

          <p className="text-lg text-gray-100 font-light leading-relaxed">
            Register to help monitor urban trees, report issues and build a greener environment.
          </p>

        </div>

      </div>

      {/* RIGHT SIDE */}

      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8 bg-gray-50 overflow-y-auto">

        <motion.div
          initial={{opacity:0,y:20}}
          animate={{opacity:1,y:0}}
          className="w-full max-w-md bg-white p-8 sm:p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 my-8 lg:my-0"
        >

          <div className="flex flex-col mb-10">

            <Link to="/" className="inline-flex items-center text-[#2E7D32] mb-8 lg:hidden">

              <TreePine className="w-6 h-6 mr-2"/>

              <span className="font-bold text-lg tracking-tight">
                TreeOrbit
              </span>

            </Link>

            <h2 className="text-3xl font-bold text-gray-900">
              Sign up
            </h2>

            <p className="text-gray-500 mt-2 text-sm">
              Create an account to get started.
            </p>

          </div>

          {error && (

            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100 flex items-start">

              <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 mr-2"></div>

              <span>{error}</span>

            </div>

          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            <input
              type="text"
              placeholder="Full Name"
              required
              value={name}
              onChange={(e)=>setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200"
            />

            <input
              type="email"
              placeholder="Email"
              required
              value={email}
              onChange={(e)=>setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200"
            />

            <input
              type="password"
              placeholder="Password"
              required
              minLength="6"
              value={password}
              onChange={(e)=>setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200"
            />

            {/* ADDRESS */}

            <input
              type="text"
              placeholder="Street Address"
              value={street}
              onChange={(e)=>setStreet(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200"
            />

            <input
              type="text"
              placeholder="City"
              value={city}
              onChange={(e)=>setCity(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200"
            />

            <input
              type="text"
              placeholder="State"
              value={state}
              onChange={(e)=>setState(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200"
            />

            <input
              type="text"
              placeholder="Pincode"
              value={pincode}
              onChange={(e)=>setPincode(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200"
            />

            {/* LOCATION */}

            <div className="flex gap-2">

              <input
                readOnly
                placeholder="Latitude, Longitude"
                value={
                  coords.latitude
                  ? `${coords.latitude}, ${coords.longitude}`
                  : ""
                }
                className="w-full px-4 py-3 rounded-xl border border-gray-200"
              />

              <button
                type="button"
                onClick={getLocation}
                className="bg-[#2E7D32] text-white px-4 rounded-xl"
              >
                <MapPin size={20}/>
              </button>

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center bg-[#2E7D32] text-white py-3.5 px-4 rounded-xl hover:bg-[#1B5E20] transition-colors disabled:opacity-70"
            >

              {loading
                ? <Loader className="animate-spin"/>
                :
                <>
                  <span className="font-bold text-base">
                    Create Account
                  </span>
                  <ArrowRight className="w-5 h-5 ml-2"/>
                </>
              }

            </button>

          </form>

          <p className="mt-8 text-center text-sm text-gray-500 font-medium">

            Already have an account?{" "}

            <Link
              to="/login"
              className="text-[#2E7D32] font-bold hover:underline"
            >
              Log in instead
            </Link>

          </p>

        </motion.div>

      </div>

    </div>

  );

};

export default Register;
