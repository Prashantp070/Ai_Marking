import React, { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'EN' | 'HI';

interface Translations {
  [key: string]: {
    EN: string;
    HI: string;
  };
}

const translations: Translations = {
  'Dashboard': { EN: 'Dashboard', HI: 'डैशबोर्ड' },
  'Reports': { EN: 'Reports', HI: 'रिपोर्ट्स' },
  'Settings': { EN: 'Settings', HI: 'सेटिंग्स' },
  'Logout': { EN: 'Log Out', HI: 'लॉग आउट' },
  'Log Out': { EN: 'Log Out', HI: 'लॉग आउट' },
  'Teachers': { EN: 'Teachers', HI: 'शिक्षक' },
  'Classes & Rosters': { EN: 'Classes & Rosters', HI: 'कक्षाएं और रोस्टर्स' },
  'Assignments': { EN: 'Assignments', HI: 'असाइनमेंट' },
  'Report Card': { EN: 'Report Card', HI: 'रिपोर्ट कार्ड' },
  'Revision Quizzes': { EN: 'Revision Quizzes', HI: 'रिवीजन क्विज़' },
  'Class Roster': { EN: 'Class Roster', HI: 'कक्षा रोस्टर' },
  'Question Papers': { EN: 'Question Papers', HI: 'प्रश्न पत्र' },
  'Question Bank': { EN: 'Question Bank', HI: 'प्रश्न बैंक' },
  'AI Evaluation Engine': { EN: 'AI Evaluation Engine', HI: 'AI मूल्यांकन इंजन' },
  'Results': { EN: 'Results', HI: 'परिणाम' },
  'Term Results': { EN: 'Term Results', HI: 'अवधि परिणाम' },
  'Plagiarism Audit': { EN: 'Plagiarism Audit', HI: 'साहित्यिक चोरी ऑडिट' },
  'Analytics Dashboard': { EN: 'Analytics Dashboard', HI: 'एनालिटिक्स डैशबोर्ड' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>('EN');

  const t = (key: string) => {
    if (translations[key] && translations[key][language]) {
      return translations[key][language];
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};




