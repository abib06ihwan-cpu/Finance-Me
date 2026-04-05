import React, { createContext, useState, useEffect } from 'react';

export const AppDataContext = createContext();

export const AppDataProvider = ({ children }) => {
  // Constants
  const baseSalary = 4836000;
  const overtimeRate = Math.floor(baseSalary / 173); // Expected normal hour calculation

  // Load from local storage or set defaults
  const [workHours, setWorkHours] = useState(() => {
    const saved = localStorage.getItem('workHours');
    return saved ? JSON.parse(saved) : {};
  });

  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('expenses');
    return saved ? JSON.parse(saved) : [];
  });

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem('workHours', JSON.stringify(workHours));
  }, [workHours]);

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  // Actions
  const updateWorkHour = (dateString, hours) => {
    const totalHours = parseInt(hours) || 0;
    const regularHours = Math.min(totalHours, 8);
    const overtimeHours = Math.max(totalHours - 8, 0);

    setWorkHours(prev => ({
      ...prev,
      [dateString]: {
        totalHours,
        regularHours,
        overtimeHours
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
      workHours,
      updateWorkHour,
      deleteWorkHour,
      expenses,
      addExpense,
      deleteExpense
    }}>
      {children}
    </AppDataContext.Provider>
  );
};
