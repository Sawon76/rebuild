
import React, { useState, useMemo, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { Analytics } from './components/Analytics';
import { ProfileSettings } from './components/ProfileSettings';
import { LoginScreen } from './components/LoginScreen';
import { Planning } from './components/Planning';
import { Toast } from './components/ui/Toast';
import { PillNav, PillNavItem } from './components/PillNav';
import { StripedPattern } from './components/ui/StripedPattern';
import { AppView, Expense, MonthlyStats, UserProfile, RecurringTransaction, SideBudget, DebtItem, ExpenseFrequency } from './types';
import { LayoutDashboard, PieChart, User, Loader2, Briefcase } from 'lucide-react';
import { loadAllData, saveFileToDrive, DriveFileIds } from './services/googleDriveService';

const App: React.FC = () => {
  // App State
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // Data State
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>([]);
  const [sideBudgets, setSideBudgets] = useState<SideBudget[]>([]);
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [monthlyBudgets, setMonthlyBudgets] = useState<Record<string, number>>({});
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'New User',
    email: '',
    avatarUrl: '',
    currencySymbol: '$'
  });

  // Persistence State
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [fileIds, setFileIds] = useState<DriveFileIds>({});
  
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  
  // Auth State
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Load Preferences & Session on Startup
  useEffect(() => {
    // 1. Theme
    const savedDarkMode = localStorage.getItem('finova_dark_mode');
    if (savedDarkMode === 'true') {
        setIsDarkMode(true);
        document.documentElement.classList.add('dark');
    }

    // 2. Auth Session Check
    const checkSession = () => {
        const storedToken = localStorage.getItem('finova_access_token');
        const storedExpiry = localStorage.getItem('finova_token_expiry');
        const storedEmail = localStorage.getItem('finova_user_email');
        const storedName = localStorage.getItem('finova_user_name');

        if (storedToken && storedExpiry) {
            const now = Date.now();
            const expiryTime = parseInt(storedExpiry, 10);
            
            // Check if token is valid (with 5 min buffer)
            if (now < expiryTime - 300000) {
                setAccessToken(storedToken);
                setIsLoggedIn(true);
                if (storedEmail) {
                    setUserProfile(prev => ({ 
                        ...prev, 
                        email: storedEmail, 
                        name: storedName || 'User' 
                    }));
                }
                
                // Immediately load data
                loadData(storedToken);
                setCurrentView(AppView.DASHBOARD);
                setIsLoadingInitial(false);
                return;
            } else {
                // Token expired
                console.log("Session expired, cleaning up.");
                handleSignOut(false); // Clean up without full reload
            }
        }
        
        // No valid session
        setIsLoadingInitial(false);
        setCurrentView(AppView.LOGIN);
    };

    checkSession();
  }, []);

  const toggleDarkMode = () => {
      const newMode = !isDarkMode;
      setIsDarkMode(newMode);
      localStorage.setItem('finova_dark_mode', String(newMode));
      if (newMode) {
          document.documentElement.classList.add('dark');
      } else {
          document.documentElement.classList.remove('dark');
      }
  };

  const handleSignOut = (showToast = true) => {
      // Clear persistence
      localStorage.removeItem('finova_access_token');
      localStorage.removeItem('finova_token_expiry');
      localStorage.removeItem('finova_user_email');
      localStorage.removeItem('finova_user_name');
      
      setAccessToken(null);
      setIsLoggedIn(false);
      
      setExpenses([]);
      setRecurringRules([]);
      setSideBudgets([]);
      setDebts([]);
      setMonthlyBudgets({});
      setUserProfile({ name: 'New User', email: '', avatarUrl: '', currencySymbol: '$' });
      setFileIds({});
      setLastSync(null);
      
      setCurrentView(AppView.LOGIN);
      if (showToast) setToast({ message: "Signed out successfully", type: 'success' });
  };

  const handleLoginSuccess = (token: string, email: string, name: string, expiresIn: number) => {
      setAccessToken(token);
      setIsLoggedIn(true);
      
      // Save Session
      const expiryTime = Date.now() + (expiresIn * 1000);
      localStorage.setItem('finova_access_token', token);
      localStorage.setItem('finova_token_expiry', expiryTime.toString());
      localStorage.setItem('finova_user_email', email);
      localStorage.setItem('finova_user_name', name);
      
      // Init profile with Google info, will be overwritten if Profile.json exists
      setUserProfile(prev => ({ ...prev, email, name }));
      
      // Trigger data load
      loadData(token);
      setCurrentView(AppView.DASHBOARD);
  };

  // --- Logic for Processing Recurring Expenses ---

  const processRecurringTransactions = (
      currentRules: RecurringTransaction[], 
      currentExpenses: Expense[]
  ): { updatedRules: RecurringTransaction[], newExpenses: Expense[], hasChanges: boolean } => {
      let hasChanges = false;
      const newExpenses: Expense[] = [];
      const updatedRules = currentRules.map(rule => {
          if (!rule.isActive) return rule;

          // Helper to create a LOCAL date object from YYYY-MM-DD string
          const parseLocalDate = (dateStr: string) => {
              const [y, m, d] = dateStr.split('-').map(Number);
              return new Date(y, m - 1, d);
          };

          const formatLocalDate = (date: Date) => {
              const y = date.getFullYear();
              const m = String(date.getMonth() + 1).padStart(2, '0');
              const d = String(date.getDate()).padStart(2, '0');
              return `${y}-${m}-${d}`;
          };

          let cursorDate: Date;
          if (rule.lastGenerated) {
               cursorDate = parseLocalDate(rule.lastGenerated);
               if (rule.frequency === 'Daily') cursorDate.setDate(cursorDate.getDate() + 1);
               if (rule.frequency === 'Monthly') cursorDate.setMonth(cursorDate.getMonth() + 1);
               if (rule.frequency === 'Yearly') cursorDate.setFullYear(cursorDate.getFullYear() + 1);
          } else {
               cursorDate = parseLocalDate(rule.startDate);
          }

          const now = new Date();
          const ruleTime = rule.time.split(':').map(Number);
          
          let lastGenDate = rule.lastGenerated;
          let ruleModified = false;
          let safetyCount = 0;
          
          while (safetyCount < 365) {
              const activationTime = new Date(cursorDate);
              activationTime.setHours(ruleTime[0], ruleTime[1], 0, 0);

              if (activationTime > now) break;

              const dateStr = formatLocalDate(cursorDate);

              if (rule.endDate) {
                  const endDateObj = parseLocalDate(rule.endDate);
                  endDateObj.setHours(23, 59, 59, 999);
                  if (activationTime > endDateObj) break;
              }

              if (!rule.skippedDates.includes(dateStr)) {
                  const expenseId = `auto-${rule.id}-${dateStr}`;
                  
                  const exists = currentExpenses.some(e => e.id === expenseId) || newExpenses.some(e => e.id === expenseId);
                  
                  if (!exists) {
                      newExpenses.push({
                          id: expenseId,
                          title: rule.title,
                          amount: rule.amount,
                          category: rule.category,
                          date: dateStr,
                          frequency: rule.frequency,
                          isGenerated: true,
                          recurringRuleId: rule.id
                      });
                      hasChanges = true;
                  }
                  
                  lastGenDate = dateStr;
                  if (lastGenDate !== rule.lastGenerated) {
                      ruleModified = true;
                      hasChanges = true;
                  }
              }

              if (rule.frequency === 'Daily') cursorDate.setDate(cursorDate.getDate() + 1);
              if (rule.frequency === 'Monthly') cursorDate.setMonth(cursorDate.getMonth() + 1);
              if (rule.frequency === 'Yearly') cursorDate.setFullYear(cursorDate.getFullYear() + 1);
              
              safetyCount++;
          }

          if (ruleModified) {
              return { ...rule, lastGenerated: lastGenDate };
          }
          return rule;
      });

      return { updatedRules, newExpenses, hasChanges };
  };

  // --- Data Loading ---

  const loadData = async (token: string) => {
      setIsSyncing(true);
      try {
          const { data, ids } = await loadAllData(token);
          
          let loadedExpenses = data.expenses || [];
          let loadedRules = data.recurring || [];

          setExpenses(loadedExpenses);
          setMonthlyBudgets(data.monthlyBudgets || {});
          
          if (data.profile) {
              setUserProfile(data.profile);
          }
          
          setRecurringRules(loadedRules);
          setSideBudgets(data.sideBudgets || []);
          setDebts(data.debts || []);
          setFileIds(ids);
          setLastSync(new Date());

          // Process Recurring
          if (loadedRules.length > 0) {
              const result = processRecurringTransactions(loadedRules, loadedExpenses);
              if (result.hasChanges) {
                  if (result.newExpenses.length > 0) {
                      const combinedExpenses = [...loadedExpenses, ...result.newExpenses];
                      setExpenses(combinedExpenses);
                      const expId = await saveFileToDrive('Expense.json', { expenses: combinedExpenses }, token, ids.expense);
                      setFileIds(prev => ({ ...prev, expense: expId }));
                      setToast({ message: `Auto-generated ${result.newExpenses.length} recurring expenses`, type: 'success' });
                  }

                  setRecurringRules(result.updatedRules);
                  const recId = await saveFileToDrive('Recurring.json', { recurring: result.updatedRules }, token, ids.recurring);
                  setFileIds(prev => ({ ...prev, recurring: recId }));
              }
          }

      } catch (error: any) {
          console.error("Load Error", error);
          if (error.message === 'UNAUTHORIZED') {
              setToast({ message: "Session expired. Please sign in again.", type: 'error' });
              handleSignOut();
          } else {
              setToast({ message: "Failed to load data from Drive.", type: 'error' });
          }
      } finally {
          setIsSyncing(false);
      }
  };

  // --- Savers ---

  const handleError = (e: any) => {
      if (e.message === 'UNAUTHORIZED') {
          setToast({ message: "Session expired. Please sign in again.", type: 'error' });
          handleSignOut();
      } else {
          setToast({ message: "Failed to save data.", type: 'error' });
      }
      return false;
  };

  const persistExpenses = async (newExpenses: Expense[]): Promise<boolean> => {
      if (!accessToken) return false;
      setIsSyncing(true);
      try {
          const id = await saveFileToDrive('Expense.json', { expenses: newExpenses }, accessToken, fileIds.expense);
          setFileIds(prev => ({ ...prev, expense: id }));
          setLastSync(new Date());
          return true;
      } catch (e) { return handleError(e); } finally { setIsSyncing(false); }
  };

  const persistBudget = async (newBudgets: Record<string, number>): Promise<boolean> => {
      if (!accessToken) return false;
      setIsSyncing(true);
      try {
          const id = await saveFileToDrive('Budget.json', { monthlyBudgets: newBudgets }, accessToken, fileIds.budget);
          setFileIds(prev => ({ ...prev, budget: id }));
          setLastSync(new Date());
          return true;
      } catch (e) { return handleError(e); } finally { setIsSyncing(false); }
  };

  const persistProfile = async (newProfile: UserProfile): Promise<boolean> => {
      if (!accessToken) return false;
      setIsSyncing(true);
      try {
          const id = await saveFileToDrive('Profile.json', { profile: newProfile }, accessToken, fileIds.profile);
          setFileIds(prev => ({ ...prev, profile: id }));
          setLastSync(new Date());
          return true;
      } catch (e) { return handleError(e); } finally { setIsSyncing(false); }
  };

  const persistRecurring = async (newRules: RecurringTransaction[]): Promise<boolean> => {
      if (!accessToken) return false;
      setIsSyncing(true);
      try {
          const id = await saveFileToDrive('Recurring.json', { recurring: newRules }, accessToken, fileIds.recurring);
          setFileIds(prev => ({ ...prev, recurring: id }));
          setLastSync(new Date());
          return true;
      } catch (e) { return handleError(e); } finally { setIsSyncing(false); }
  };

  const persistSideBudgets = async (newBudgets: SideBudget[]): Promise<boolean> => {
      if (!accessToken) return false;
      setIsSyncing(true);
      try {
          const id = await saveFileToDrive('SideBudget.json', { sideBudgets: newBudgets }, accessToken, fileIds.sideBudget);
          setFileIds(prev => ({ ...prev, sideBudget: id }));
          setLastSync(new Date());
          return true;
      } catch (e) { return handleError(e); } finally { setIsSyncing(false); }
  };

  const persistDebts = async (newDebts: DebtItem[]): Promise<boolean> => {
      if (!accessToken) return false;
      setIsSyncing(true);
      try {
          const id = await saveFileToDrive('Debt.json', { debts: newDebts }, accessToken, fileIds.debt);
          setFileIds(prev => ({ ...prev, debt: id }));
          setLastSync(new Date());
          return true;
      } catch (e) { return handleError(e); } finally { setIsSyncing(false); }
  };

  // --- Logic for Data Calculation ---

  const getMonthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

  const isExpenseInMonth = (expense: Expense, targetDate: Date): boolean => {
    const expDate = new Date(expense.date);
    return expDate.getMonth() === targetDate.getMonth() && expDate.getFullYear() === targetDate.getFullYear();
  };

  const currentMonthStats: MonthlyStats = useMemo(() => {
    let rollover = 0;
    const startYear = expenses.length > 0 ? 
        Math.min(...expenses.map(e => new Date(e.date).getFullYear())) : 
        currentDate.getFullYear();
        
    const startDate = new Date(startYear, 0, 1);
    const itr = new Date(startDate);
    
    while (itr < new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)) {
        const key = getMonthKey(itr);
        const budget = monthlyBudgets[key] || 0;
        let spent = 0;
        expenses.forEach(e => {
            if (isExpenseInMonth(e, itr)) {
                spent += e.amount;
            }
        });
        rollover += (budget - spent);
        itr.setMonth(itr.getMonth() + 1);
    }

    const currentKey = getMonthKey(currentDate);
    const budgetLimit = monthlyBudgets[currentKey] || 0;
    const currentExpenses = expenses.filter(e => isExpenseInMonth(e, currentDate));
    const totalSpent = currentExpenses.reduce((sum, e) => sum + e.amount, 0);

    return {
        monthKey: currentKey,
        budgetLimit,
        rollover,
        totalSpent,
        balance: (budgetLimit + rollover) - totalSpent
    };
  }, [currentDate, expenses, monthlyBudgets]);

  const displayExpenses = useMemo(() => {
      return expenses.filter(e => isExpenseInMonth(e, currentDate))
        .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [currentDate, expenses]);


  // --- Action Handlers ---

  const handleAddExpense = (data: any, isRecurringRule: boolean) => {
    const safeId = `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    
    if (isRecurringRule) {
        const newRule = { ...data, id: safeId };
        const updatedRules = [...recurringRules, newRule];
        setRecurringRules(updatedRules);
        persistRecurring(updatedRules);
        const result = processRecurringTransactions(updatedRules, expenses);
        if (result.hasChanges) {
             const combined = [...expenses, ...result.newExpenses];
             setExpenses(combined);
             persistExpenses(combined);
             setRecurringRules(result.updatedRules);
             persistRecurring(result.updatedRules);
        } else {
             setToast({ message: 'Recurring rule added', type: 'success' });
        }

    } else {
        const updatedExpenses = [...expenses, { ...data, id: safeId }];
        setExpenses(updatedExpenses);
        persistExpenses(updatedExpenses);
    }
  };

  const handleEditExpense = (updatedExpense: Expense) => {
    const updatedExpenses = expenses.map(e => e.id === updatedExpense.id ? updatedExpense : e);
    setExpenses(updatedExpenses);
    persistExpenses(updatedExpenses);
  };

  const handleDeleteExpense = (id: string) => {
    const previousExpenses = [...expenses];
    const updatedExpenses = expenses.filter(e => e.id !== id);
    setExpenses(updatedExpenses);
    setToast({ message: 'Expense deleted successfully', type: 'success' });
    persistExpenses(updatedExpenses).then((success) => {
        if (!success) setExpenses(previousExpenses);
    });
  };
  
  const handleBulkDeleteExpenses = (ids: string[]) => {
    if (!window.confirm(`Delete ${ids.length} expenses?`)) return;
    const previousExpenses = [...expenses];
    const updatedExpenses = expenses.filter(e => !ids.includes(e.id));
    setExpenses(updatedExpenses);
    setToast({ message: `${ids.length} expenses deleted`, type: 'success' });
    persistExpenses(updatedExpenses).then((success) => {
        if (!success) setExpenses(previousExpenses);
    });
  };

  const handleToggleRecurring = (id: string, currentStatus: boolean) => {
      const updatedRules = recurringRules.map(r => r.id === id ? { ...r, isActive: !currentStatus } : r);
      setRecurringRules(updatedRules);
      persistRecurring(updatedRules);
  };

  const handleSkipRecurring = (id: string, dateToSkip: string) => {
      const updatedRules = recurringRules.map(r => {
          if (r.id === id) {
              return { ...r, skippedDates: [...r.skippedDates, dateToSkip] };
          }
          return r;
      });
      setRecurringRules(updatedRules);
      persistRecurring(updatedRules);
      setToast({ message: `Skipped payment for ${dateToSkip}`, type: 'success' });
  };

  const handleDeleteRecurringRule = (id: string) => {
      if(!window.confirm("Delete this recurring rule? Existing generated expenses will remain.")) return;
      const updatedRules = recurringRules.filter(r => r.id !== id);
      setRecurringRules(updatedRules);
      persistRecurring(updatedRules);
  };

  const handleSaveSideBudget = (updatedBudget: SideBudget) => {
      const exists = sideBudgets.find(b => b.id === updatedBudget.id);
      let newBudgets = [];
      if (exists) {
          newBudgets = sideBudgets.map(b => b.id === updatedBudget.id ? updatedBudget : b);
          // Check if it was closed
          if (exists.isActive && !updatedBudget.isActive) {
               setToast({ message: 'Budget finished & moved to History', type: 'success' });
          } else {
               setToast({ message: 'Side budget updated', type: 'success' });
          }
      } else {
          newBudgets = [...sideBudgets, updatedBudget];
          setToast({ message: 'Side budget created', type: 'success' });
      }
      setSideBudgets(newBudgets);
      persistSideBudgets(newBudgets);
  };

  const handleDeleteSideBudget = (id: string) => {
      const newBudgets = sideBudgets.filter(b => b.id !== id);
      setSideBudgets(newBudgets);
      persistSideBudgets(newBudgets);
      setToast({ message: 'Side budget deleted', type: 'success' });
  };

  const handleSaveDebt = (debt: DebtItem) => {
      const exists = debts.find(d => d.id === debt.id);
      let newDebts = [];
      if (exists) {
          newDebts = debts.map(d => d.id === debt.id ? debt : d);
          setToast({ message: 'Debt record updated', type: 'success' });
      } else {
          newDebts = [...debts, debt];
          setToast({ message: 'Debt record created', type: 'success' });
      }
      setDebts(newDebts);
      persistDebts(newDebts);
  };

  const handleDeleteDebt = (id: string) => {
      const newDebts = debts.filter(d => d.id !== id);
      setDebts(newDebts);
      persistDebts(newDebts);
      setToast({ message: 'Record deleted', type: 'success' });
  };

  const handleSettleDebt = (debt: DebtItem) => {
      // 1. Mark as settled in debts
      const updatedDebt = { ...debt, isSettled: true, settledDate: new Date().toISOString().split('T')[0] };
      const newDebts = debts.map(d => d.id === debt.id ? updatedDebt : d);
      setDebts(newDebts);
      persistDebts(newDebts);

      // 2. Create corresponding financial transaction
      // If Type is LEND (Asset): receiving money back -> Negative Expense (Income)
      // If Type is BORROW (Liability): paying money -> Positive Expense
      
      const isLend = debt.type === 'LEND';
      const expenseAmount = isLend ? -Math.abs(debt.amount) : Math.abs(debt.amount);
      const category = isLend ? 'Income' : 'Debt Payment';
      const title = isLend ? `Repayment: ${debt.person}` : `Paid Back: ${debt.person}`;

      const newExpense: Expense = {
          id: `${Date.now()}-settle`,
          title: title,
          amount: expenseAmount,
          category: category,
          date: new Date().toISOString().split('T')[0],
          frequency: ExpenseFrequency.ONE_TIME
      };

      const updatedExpenses = [...expenses, newExpense];
      setExpenses(updatedExpenses);
      persistExpenses(updatedExpenses);

      setToast({ message: isLend ? 'Money received & added to balance' : 'Payment recorded', type: 'success' });
  };

  const handleSetBudget = (amount: number) => {
    const updatedBudgets = {
        ...monthlyBudgets,
        [getMonthKey(currentDate)]: amount
    };
    setMonthlyBudgets(updatedBudgets);
    persistBudget(updatedBudgets);
    setToast({ message: 'Budget updated', type: 'success' });
  };

  const changeMonth = (delta: number) => {
      const newDate = new Date(currentDate);
      newDate.setMonth(newDate.getMonth() + delta);
      setCurrentDate(newDate);
  };

  const handleSaveProfile = (p: UserProfile) => {
      setUserProfile(p);
      persistProfile(p);
      setToast({ message: 'Profile saved', type: 'success' });
  };

  // Update Nav Items for new Planning view and reduced size
  const navItems: PillNavItem[] = useMemo(() => [
      { label: 'Home', view: AppView.DASHBOARD, icon: <LayoutDashboard size={20} /> },
      { label: 'Planning', view: AppView.PLANNING, icon: <Briefcase size={20} /> },
      { label: 'Analytics', view: AppView.ANALYTICS, icon: <PieChart size={20} /> },
      { label: 'Profile', view: AppView.PROFILE, icon: <User size={20} /> },
  ], []);

  // Update CSS Variables for Smaller Nav
  const navStyle = {
    ['--nav-h']: '56px',
    ['--pill-pad-x']: '12px',
    ['--pill-gap']: '6px'
  } as React.CSSProperties;

  const renderView = () => {
    if (isLoadingInitial) {
        return (
            <div className="flex h-full items-center justify-center pt-40 flex-col gap-4 text-gray-400 dark:text-gray-500">
                <Loader2 className="animate-spin text-finova-main" size={40} />
            </div>
        );
    }

    if (currentView === AppView.LOGIN) {
        return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
    }

    switch (currentView) {
      case AppView.DASHBOARD:
        return (
          <Dashboard 
            stats={currentMonthStats}
            expenses={displayExpenses}
            currentDate={currentDate}
            profile={userProfile}
            recurringRules={recurringRules}
            sideBudgets={sideBudgets}
            debts={debts}
            onPrevMonth={() => changeMonth(-1)}
            onNextMonth={() => changeMonth(1)}
            onAddExpense={handleAddExpense}
            onEditExpense={handleEditExpense}
            onDeleteExpense={handleDeleteExpense}
            onBulkDeleteExpenses={handleBulkDeleteExpenses}
            onToggleRecurring={handleToggleRecurring}
            onSkipRecurring={handleSkipRecurring}
            onDeleteRecurringRule={handleDeleteRecurringRule}
            onSaveSideBudget={handleSaveSideBudget}
            onDeleteSideBudget={handleDeleteSideBudget}
            onSaveDebt={handleSaveDebt}
            onDeleteDebt={handleDeleteDebt}
            onSettleDebt={handleSettleDebt}
            onSetBudget={handleSetBudget}
          />
        );
      case AppView.PLANNING:
          return (
              <Planning
                  sideBudgets={sideBudgets}
                  debts={debts}
                  currencySymbol={userProfile.currencySymbol || '$'}
                  onSaveSideBudget={handleSaveSideBudget}
                  onDeleteSideBudget={handleDeleteSideBudget}
                  onSaveDebt={handleSaveDebt}
                  onDeleteDebt={handleDeleteDebt}
                  onSettleDebt={handleSettleDebt}
              />
          );
      case AppView.ANALYTICS:
        return <Analytics expenses={expenses} currentDate={currentDate} />; 
      case AppView.PROFILE:
        return (
            <ProfileSettings 
                profile={userProfile}
                onSaveProfile={handleSaveProfile}
                onSignOut={() => handleSignOut(true)}
                lastSync={lastSync}
                isSyncing={isSyncing}
                isDarkMode={isDarkMode}
                onToggleDarkMode={toggleDarkMode}
            />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black font-sans flex justify-center transition-colors">
      <div className="w-full max-w-md relative min-h-screen transition-colors overflow-hidden flex flex-col">
        
        {/* Striped Pattern Background */}
        <div className="fixed inset-0 -z-10 h-full w-full bg-gray-50 dark:bg-black overflow-hidden pointer-events-none max-w-md mx-auto">
             <StripedPattern
                className="[mask-image:radial-gradient(400px_circle_at_center,white,transparent)] text-gray-200 dark:text-gray-800"
                width={32}
                height={32}
             />
        </div>

        <div className={`min-h-screen ${currentView === AppView.LOGIN ? '' : 'pt-8 px-4 pb-32'}`}>
          {renderView()}
        </div>
        
        {currentView !== AppView.LOGIN && (
            <div className="fixed bottom-6 left-0 right-0 z-[40] flex justify-center pointer-events-none">
                <div className="pointer-events-auto" style={navStyle}>
                    <PillNav 
                        items={navItems} 
                        activeView={currentView} 
                        onNavClick={setCurrentView}
                        baseColor={isDarkMode ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)'}
                        pillTextColor={isDarkMode ? '#ffffff' : '#0F2E35'}
                        pillColor="#00949E"
                        hoveredPillTextColor="#ffffff"
                    />
                </div>
            </div>
        )}
        {toast && (
          <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
        )}
      </div>
    </div>
  );
};

export default App;
