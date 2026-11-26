import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, EmmaService } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('emma_current_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  // Sync with Supabase Auth if configured
  useEffect(() => {
    if (isSupabaseConfigured() && supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          EmmaService.getProfile(session.user.id).then((profile) => {
            if (profile) {
              const fullUser = { ...profile, email: session.user.email };
              setCurrentUser(fullUser);
              localStorage.setItem('emma_current_user', JSON.stringify(fullUser));
            }
          });
        }
        setLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          const profile = await EmmaService.getProfile(session.user.id);
          if (profile) {
            const fullUser = { ...profile, email: session.user.email };
            setCurrentUser(fullUser);
            localStorage.setItem('emma_current_user', JSON.stringify(fullUser));
          }
        } else {
          // If no session from supabase, check if we had a local user
        }
      });

      return () => subscription.unsubscribe();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password, expectedRole) => {
    // If Supabase configured, authenticate with Supabase Auth
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data?.user) {
        const profile = await EmmaService.getProfile(data.user.id);
        if (profile) {
          if (expectedRole && profile.role !== expectedRole) {
            throw new Error(`This account is registered as a ${profile.role}. Please log in via the ${profile.role} portal.`);
          }
          const fullUser = { ...profile, email: data.user.email };
          setCurrentUser(fullUser);
          localStorage.setItem('emma_current_user', JSON.stringify(fullUser));
          return fullUser;
        }
      }
    }

    // Local authentication fallback
    const profiles = JSON.parse(localStorage.getItem('emma_db_profiles') || '[]');
    const matched = profiles.find(p => p.email?.toLowerCase() === email.toLowerCase());
    if (!matched) {
      throw new Error('Account not found with this email. Please register first.');
    }
    if (expectedRole && matched.role !== expectedRole) {
      throw new Error(`This account is registered as a ${matched.role}. Please switch to the ${matched.role} portal.`);
    }

    setCurrentUser(matched);
    localStorage.setItem('emma_current_user', JSON.stringify(matched));
    return matched;
  };

  const register = async (userData) => {
    const userId = crypto.randomUUID ? crypto.randomUUID() : 'usr_' + Date.now();
    const qrCodeId = userData.role === 'user' 
      ? `EMMA-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-4)}`
      : `EMMA-COL-${Math.floor(1000 + Math.random() * 9000)}`;

    const newProfile = {
      id: userId,
      full_name: userData.fullName,
      phone: userData.phone,
      email: userData.email,
      role: userData.role, // 'user' | 'collector'
      company_name: userData.companyName || '',
      drop_address: userData.dropAddress || '',
      drop_lat: userData.dropLat || 28.6139,
      drop_lng: userData.dropLng || 77.2090,
      qr_code_id: qrCodeId,
      created_at: new Date().toISOString()
    };

    // If Supabase configured, create user in Supabase auth and profiles table
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: userData.email,
          password: userData.password,
          options: {
            data: {
              full_name: userData.fullName,
              role: userData.role
            }
          }
        });
        if (authError) throw authError;
        if (authData?.user) {
          newProfile.id = authData.user.id;
          await EmmaService.updateProfile(newProfile);
        }
      } catch (err) {
        console.warn('Supabase Auth error, saving profile locally:', err);
      }
    }

    // Store in EmmaService
    await EmmaService.updateProfile(newProfile);
    setCurrentUser(newProfile);
    localStorage.setItem('emma_current_user', JSON.stringify(newProfile));
    return newProfile;
  };

  const updateCurrentUser = async (updates) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...updates };
    await EmmaService.updateProfile(updated);
    setCurrentUser(updated);
    localStorage.setItem('emma_current_user', JSON.stringify(updated));
    return updated;
  };

  const logout = async () => {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.error(e);
      }
    }
    setCurrentUser(null);
    localStorage.removeItem('emma_current_user');
  };

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, register, logout, updateCurrentUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
