import React, { createContext, useContext, useEffect, useState } from 'react';
import { PharmacyLicense } from '../types/pharmacy';
import {
  getPharmacyLicenseFromFirestore,
  savePharmacyLicenseToFirestore,
  deletePharmacyLicenseFromFirestore
} from '../lib/firebase';

const LICENSE_STORAGE_KEY = 'bendary_pharmacy_license_v1';

interface LicenseContextValue {
  license: PharmacyLicense | null;
  loadingLicense: boolean;
  saveLicense: (lic: PharmacyLicense) => Promise<void>;
  clearLicense: () => Promise<void>;
}

const LicenseContext = createContext<LicenseContextValue>({
  license: null,
  loadingLicense: false,
  saveLicense: async () => {},
  clearLicense: async () => {}
});

export const LicenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [license, setLicense] = useState<PharmacyLicense | null>(() => {
    try {
      const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loadingLicense, setLoadingLicense] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const res = await fetch('/api/license');
        if (res.ok) {
          const data = await res.json();
          if (mounted && data.license) {
            setLicense(data.license);
            localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(data.license));
            setLoadingLicense(false);
            return;
          }
        }
      } catch {
        // Fallback to Firestore
      }
      const fsLic = await getPharmacyLicenseFromFirestore();
      if (mounted && fsLic) {
        setLicense(fsLic);
        localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(fsLic));
      }
      if (mounted) setLoadingLicense(false);
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const saveLicense = async (lic: PharmacyLicense) => {
    setLicense(lic);
    try {
      localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(lic));
    } catch {
      // Ignore storage quota warning if large image
    }
    try {
      await fetch('/api/license', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lic)
      });
    } catch {
      // Server offline fallback
    }
    await savePharmacyLicenseToFirestore(lic);
  };

  const clearLicense = async () => {
    setLicense(null);
    localStorage.removeItem(LICENSE_STORAGE_KEY);
    try {
      await fetch('/api/license', { method: 'DELETE' });
    } catch {
      // Ignore
    }
    await deletePharmacyLicenseFromFirestore();
  };

  return (
    <LicenseContext.Provider value={{ license, loadingLicense, saveLicense, clearLicense }}>
      {children}
    </LicenseContext.Provider>
  );
};

export const useLicense = () => useContext(LicenseContext);
