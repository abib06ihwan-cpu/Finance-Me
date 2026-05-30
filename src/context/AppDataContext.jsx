import React, { createContext, useState, useEffect } from 'react';

export const AppDataContext = createContext();

export const AppDataProvider = ({ children }) => {
  // Constants
  const baseSalary = 4838000;
  const overtimeRate = Math.floor(baseSalary / 173); // Expected normal hour calculation
  const OVERTIME_BASE_RATE = 27098.265; // Derived from 4,688,000 / 173 to match the exact rupiah values

  // Load from local storage or set defaults
  const [workHours, setWorkHours] = useState(() => {
    const saved = localStorage.getItem('workHours');
    return saved ? JSON.parse(saved) : {};
  });

  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('expenses');
    return saved ? JSON.parse(saved) : [];
  });

  const [holidays, setHolidays] = useState(() => {
    const saved = localStorage.getItem('indonesianHolidays');
    return saved ? JSON.parse(saved) : {};
  });

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem('workHours', JSON.stringify(workHours));
  }, [workHours]);

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  // Fetch real-time Indonesian holidays (previous, current, and next year)
  useEffect(() => {
    const fetchHolidays = async () => {
      try {
        const year = new Date().getFullYear();
        const yearsToFetch = [year - 1, year, year + 1];
        const allHolidays = {};
        
        await Promise.all(
          yearsToFetch.map(async (y) => {
            try {
              const res = await fetch(`https://api-harilibur.pages.dev/api?year=${y}`);
              if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                  data.forEach((h) => {
                    allHolidays[h.holiday_date] = {
                      name: h.holiday_name,
                      isNational: h.is_national_holiday
                    };
                  });
                }
              }
            } catch (err) {
              console.error(`Failed to fetch holidays for year ${y}:`, err);
            }
          })
        );
        
        if (Object.keys(allHolidays).length > 0) {
          setHolidays(allHolidays);
          localStorage.setItem('indonesianHolidays', JSON.stringify(allHolidays));
        }
      } catch (e) {
        console.error('Error fetching holidays:', e);
      }
    };
    
    fetchHolidays();
  }, []);

  // Actions
  const updateWorkHour = (dateString, { startTime, endTime, totalHours, isManualHoliday, holidayName, jadwal }) => {
    const tHours = parseFloat(totalHours) || 0;
    
    const dateObj = new Date(dateString);
    const isSunday = dateObj.getDay() === 0;
    const isSaturday = dateObj.getDay() === 6;
    const apiHoliday = holidays[dateString];
    
    const isHoliday = isSunday || !!apiHoliday || !!isManualHoliday;
    const computedHolidayName = holidayName || (apiHoliday ? apiHoliday.name : (isSunday ? 'Hari Minggu' : ''));
    
    let regularHours = 0;
    let overtimeHours = 0;
    let overtimeIndex = 0;
    let overtimePay = 0;
    let dayType = 'workday';
    
    if (isHoliday) {
      dayType = 'holiday';
      regularHours = 0;
      overtimeHours = tHours;
      if (tHours > 0) {
        if (tHours <= 7) {
          overtimeIndex = tHours * 2.0;
        } else if (tHours === 8) {
          overtimeIndex = 17.0;
        } else {
          overtimeIndex = 17.0 + (tHours - 8) * 4.0;
        }
        overtimePay = Math.round(overtimeIndex * OVERTIME_BASE_RATE);
      }
    } else if (isSaturday) {
      dayType = 'saturday';
      regularHours = 0;
      if (tHours > 0) {
        if (tHours === 12) {
          overtimeHours = 4;
          overtimeIndex = 7.5; // Corresponds to workday 4h rate (1.5 + 3 * 2.0)
          overtimePay = 203237; // Flat Rp 203.237
        } else {
          overtimeHours = 3;
          overtimeIndex = 5.5; // Corresponds to workday 3h rate (1.5 + 2 * 2.0)
          overtimePay = 149040; // Flat Rp 149,040
        }
      }
    } else {
      dayType = 'workday';
      regularHours = Math.min(tHours, 7);
      overtimeHours = Math.max(tHours - 7, 0);
      if (overtimeHours > 0) {
        if (overtimeHours <= 1) {
          overtimeIndex = overtimeHours * 1.5;
        } else {
          overtimeIndex = 1.5 + (overtimeHours - 1) * 2.0;
        }
        overtimePay = Math.round(overtimeIndex * OVERTIME_BASE_RATE);
      }
    }
    
    const insentifMalam = (jadwal === 'Shift Malam') ? 25000 : 0;
    
    setWorkHours(prev => ({
      ...prev,
      [dateString]: {
        startTime: startTime || '',
        endTime: endTime || '',
        totalHours: tHours,
        regularHours,
        overtimeHours,
        overtimeIndex,
        overtimePay,
        isHoliday,
        holidayName: isHoliday ? computedHolidayName : '',
        isManualHoliday: !!isManualHoliday,
        dayType,
        jadwal: jadwal || (isHoliday ? 'HLM' : isSaturday ? 'HLS' : 'Reguler'),
        insentifMalam
      }
    }));
  };

  const deleteWorkHour = (dateString) => {
    setWorkHours(prev => {
      const copy = { ...prev };
      delete copy[dateString];
      return copy;
    });
  };

  const addExpense = (expense) => {
    setExpenses(prev => [...prev, { ...expense, id: Date.now() }]);
  };

  const deleteExpense = (id) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  return (
    <AppDataContext.Provider value={{
      baseSalary,
      overtimeRate,
      OVERTIME_BASE_RATE,
      workHours,
      updateWorkHour,
      deleteWorkHour,
      expenses,
      addExpense,
      deleteExpense,
      holidays
    }}>
      {children}
    </AppDataContext.Provider>
  );
};
