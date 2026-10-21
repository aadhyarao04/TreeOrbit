import React, { useState, useEffect } from "react";
import api from "../utils/api";
import { AuthContext } from './authContextValue';

export const AuthProvider = ({ children }) => {

  const [user,setUser] = useState(null);
  const [loading,setLoading] = useState(true);

  /* LOAD USER WHEN APP STARTS */

  useEffect(()=>{

    const loadUser = async () => {

      const token = localStorage.getItem("token");

      if(!token){
        setLoading(false);
        return;
      }

      try{

        const {data} = await api.get("/users/profile");

        setUser(data);

      }
      catch(err){
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
        }
        setUser(null);

      }

      setLoading(false);

    };

    loadUser();

  },[]);

  /* LOGIN */

  const login = async (email,password)=>{

    const {data} = await api.post("/users/login",{
      email,
      password
    });

    localStorage.setItem("token",data.token);

    setUser({
      _id:data._id,
      name:data.name,
      email:data.email,
      role:data.role
    });

  };

  /* REGISTER */

  const register = async (
    name,
    email,
    password,
    street,
    city,
    state,
    pincode,
    latitude,
    longitude
  )=>{

    const {data} = await api.post("/users",{

      name,
      email,
      password,

      street,
      city,
      state,
      pincode,

      latitude,
      longitude

    });

    localStorage.setItem("token",data.token);

    setUser({
      _id:data._id,
      name:data.name,
      email:data.email,
      role:data.role
    });

  };

  /* LOGOUT */

  const logout = ()=>{

    localStorage.removeItem("token");
    setUser(null);

  };

  const value = {
    user,
    login,
    register,
    logout,
    loading
  };

  return (

    <AuthContext.Provider value={value}>

      {!loading && children}

    </AuthContext.Provider>

  );

};
