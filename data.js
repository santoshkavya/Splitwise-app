// ===== DATA MANAGEMENT SYSTEM =====

// Storage keys
const STORAGE_KEYS = {
    USER: 'splitapp_user',
    FRIENDS: 'splitapp_friends',
    GROUPS: 'splitapp_groups',
    EXPENSES: 'splitapp_expenses',
    SETTLEMENTS: 'splitapp_settlements'
};

// ===== UTILITY FUNCTIONS =====

// Generate unique ID
function generateId() {
    return 'id_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

// Get current timestamp
function getCurrentTimestamp() {
    return new Date().toISOString();
}

// Safe JSON parse with fallback
function safeJsonParse(str, fallback = []) {
    try {
        return JSON.parse(str) || fallback;
    } catch (e) {
        return fallback;
    }
}

// ===== CORE DATA FUNCTIONS =====

// ===== USER MANAGEMENT =====

function getCurrentUser() {
    const userData = localStorage.getItem(STORAGE_KEYS.USER);
    return safeJsonParse(userData, null);
}

function setCurrentUser(userData) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
}

function isUserLoggedIn() {
    return getCurrentUser() !== null;
}

// ===== FRIENDS MANAGEMENT =====

function getFriends() {
    const friends = localStorage.getItem(STORAGE_KEYS.FRIENDS);
    return safeJsonParse(friends, []);
}

function addFriend(friend) {
    const friends = getFriends();
    
    // Check if friend already exists
    const existingFriend = friends.find(f => f.name.toLowerCase() === friend.name.toLowerCase());
    if (existingFriend) {
        return existingFriend;
    }
    
    friends.push({
        ...friend,
        id: friend.id || generateId(),
        createdAt: friend.createdAt || getCurrentTimestamp()
    });
    
    localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(friends));
    return friend;
}

function updateFriend(friendId, updatedData) {
    const friends = getFriends();
    const friendIndex = friends.findIndex(f => f.id === friendId);
    
    if (friendIndex !== -1) {
        friends[friendIndex] = {
            ...friends[friendIndex],
            ...updatedData,
            updatedAt: getCurrentTimestamp()
        };
        localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(friends));
        return friends[friendIndex];
    }
    
    return null;
}

function deleteFriend(friendId) {
    const friends = getFriends();
    const filteredFriends = friends.filter(f => f.id !== friendId);
    localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(filteredFriends));
    
    // Also remove all expenses with this friend
    const expenses = getExpenses();
    const filteredExpenses = expenses.filter(e => e.splitWith !== friendId);
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(filteredExpenses));
}

function getFriendById(friendId) {
    const friends = getFriends();
    return friends.find(f => f.id === friendId);
}

// ===== GROUPS MANAGEMENT =====

function getGroups() {
    const groups = localStorage.getItem(STORAGE_KEYS.GROUPS);
    return safeJsonParse(groups, []);
}

function addGroup(group) {
    const groups = getGroups();
    
    groups.push({
        ...group,
        id: group.id || generateId(),
        createdAt: group.createdAt || getCurrentTimestamp()
    });
    
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
    return group;
}

function updateGroup(groupId, updatedData) {
    const groups = getGroups();
    const groupIndex = groups.findIndex(g => g.id === groupId);
    
    if (groupIndex !== -1) {
        groups[groupIndex] = {
            ...groups[groupIndex],
            ...updatedData,
            updatedAt: getCurrentTimestamp()
        };
        localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
        return groups[groupIndex];
    }
    
    return null;
}

function deleteGroup(groupId) {
    const groups = getGroups();
    const filteredGroups = groups.filter(g => g.id !== groupId);
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(filteredGroups));
    
    // Also remove all expenses in this group
    const expenses = getExpenses();
    const filteredExpenses = expenses.filter(e => e.groupId !== groupId);
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(filteredExpenses));
}

function getGroupById(groupId) {
    const groups = getGroups();
    return groups.find(g => g.id === groupId);
}

function addMemberToGroup(groupId, member) {
    const group = getGroupById(groupId);
    if (group) {
        if (!group.members.find(m => m.id === member.id)) {
            group.members.push(member);
            updateGroup(groupId, group);
        }
    }
}

function removeMemberFromGroup(groupId, memberId) {
    const group = getGroupById(groupId);
    if (group) {
        group.members = group.members.filter(m => m.id !== memberId);
        updateGroup(groupId, group);
    }
}

// ===== EXPENSES MANAGEMENT =====

function getExpenses() {
    const expenses = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    return safeJsonParse(expenses, []);
}

function addExpense(expense) {
    const expenses = getExpenses();
    
    expenses.push({
        ...expense,
        id: expense.id || generateId(),
        createdAt: expense.createdAt || getCurrentTimestamp(),
        settled: expense.settled || false
    });
    
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
    return expense;
}

function updateExpense(expenseId, updatedData) {
    const expenses = getExpenses();
    const expenseIndex = expenses.findIndex(e => e.id === expenseId);
    
    if (expenseIndex !== -1) {
        expenses[expenseIndex] = {
            ...expenses[expenseIndex],
            ...updatedData,
            updatedAt: getCurrentTimestamp()
        };
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
        return expenses[expenseIndex];
    }
    
    return null;
}

function deleteExpense(expenseId) {
    const expenses = getExpenses();
    const filteredExpenses = expenses.filter(e => e.id !== expenseId);
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(filteredExpenses));
}

function getFriendExpenses(friendId) {
    const expenses = getExpenses();
    return expenses.filter(e => e.type === 'friend' && e.splitWith === friendId);
}

function getGroupExpenses(groupId) {
    const expenses = getExpenses();
    return expenses.filter(e => e.type === 'group' && e.groupId === groupId);
}

function getRecentExpenses(limit = 10) {
    const expenses = getExpenses();
    return expenses
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit);
}

// ===== BALANCE CALCULATIONS =====

function calculateFriendBalance(friendId) {
    const expenses = getFriendExpenses(friendId);
    let balance = 0;
    
    expenses.forEach(expense => {
        if (!expense.settled) {
            const yourShare = expense.yourShare || (expense.amount / 2);
            const friendShare = expense.amount - yourShare;
            const youOweThem = yourShare - expense.youPaid;
            balance -= youOweThem; // Negative means you owe them, positive means they owe you
        }
    });
    
    return Math.round(balance * 100) / 100; // Round to 2 decimal places
}

function calculateGroupBalance(groupId) {
    const expenses = getGroupExpenses(groupId);
    let balance = 0;
    
    expenses.forEach(expense => {
        if (!expense.settled && expense.splitData) {
            const yourShare = expense.splitData['user'] || 0;
            const youPaid = expense.paidBy === 'user' ? expense.amount : 0;
            balance += youPaid - yourShare;
        }
    });
    
    return Math.round(balance * 100) / 100;
}

function calculateMemberBalance(groupId, memberId) {
    const expenses = getGroupExpenses(groupId);
    let balance = 0;
    
    expenses.forEach(expense => {
        if (!expense.settled && expense.splitData) {
            const memberShare = expense.splitData[memberId] || 0;
            const memberPaid = expense.paidBy === memberId ? expense.amount : 0;
            balance += memberPaid - memberShare;
        }
    });
    
    return Math.round(balance * 100) / 100;
}

function calculateGroupMemberBalances(groupId) {
    const group = getGroupById(groupId);
    if (!group) return [];
    
    const allMembers = [
        { id: 'user', name: 'You' },
        ...group.members
    ];
    
    return allMembers.map(member => ({
        id: member.id,
        name: member.name,
        balance: calculateMemberBalance(groupId, member.id)
    }));
}

function calculateTotalOwed() {
    const friends = getFriends();
    let totalOwed = 0;
    
    friends.forEach(friend => {
        const balance = calculateFriendBalance(friend.id);
        if (balance < 0) {
            totalOwed += Math.abs(balance);
        }
    });
    
    const groups = getGroups();
    groups.forEach(group => {
        const balance = calculateGroupBalance(group.id);
        if (balance < 0) {
            totalOwed += Math.abs(balance);
        }
    });
    
    return Math.round(totalOwed * 100) / 100;
}

function calculateTotalOwing() {
    const friends = getFriends();
    let totalOwing = 0;
    
    friends.forEach(friend => {
        const balance = calculateFriendBalance(friend.id);
        if (balance > 0) {
            totalOwing += balance;
        }
    });
    
    const groups = getGroups();
    groups.forEach(group => {
        const balance = calculateGroupBalance(group.id);
        if (balance > 0) {
            totalOwing += balance;
        }
    });
    
    return Math.round(totalOwing * 100) / 100;
}

// ===== SETTLEMENT FUNCTIONS =====

function getSettlements() {
    const settlements = localStorage.getItem(STORAGE_KEYS.SETTLEMENTS);
    return safeJsonParse(settlements, []);
}

function addSettlement(settlement) {
    const settlements = getSettlements();
    
    settlements.push({
        ...settlement,
        id: settlement.id || generateId(),
        createdAt: settlement.createdAt || getCurrentTimestamp()
    });
    
    localStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify(settlements));
    return settlement;
}

function settleUpWithFriend(friendId, paymentMethod = '', note = '') {
    const expenses = getFriendExpenses(friendId);
    const balance = calculateFriendBalance(friendId);
    
    if (Math.abs(balance) < 0.01) {
        return false; // Already settled
    }
    
    // Mark all unsettled expenses as settled
    expenses.forEach(expense => {
        if (!expense.settled) {
            updateExpense(expense.id, { settled: true, settledAt: getCurrentTimestamp() });
        }
    });
    
    // Record the settlement
    const settlement = {
        type: 'friend',
        friendId: friendId,
        amount: Math.abs(balance),
        paidBy: balance < 0 ? 'user' : 'friend',
        paymentMethod: paymentMethod,
        note: note
    };
    
    addSettlement(settlement);
    return true;
}

function settleUpGroup(groupId, settlements = []) {
    const expenses = getGroupExpenses(groupId);
    
    // Mark all unsettled expenses as settled
    expenses.forEach(expense => {
        if (!expense.settled) {
            updateExpense(expense.id, { settled: true, settledAt: getCurrentTimestamp() });
        }
    });
    
    // Record individual settlements
    settlements.forEach(settlement => {
        addSettlement({
            type: 'group',
            groupId: groupId,
            ...settlement
        });
    });
    
    return true;
}

// ===== SAMPLE DATA FUNCTIONS =====

function initializeSampleData() {
    const friends = getFriends();
    const groups = getGroups();
    
    // Add sample friends if none exist
    if (friends.length === 0) {
        const sampleFriends = [
            { name: 'Alex Kumar', email: 'alex@example.com', phone: '+91 9876543210' },
            { name: 'Priya Shah', email: 'priya@example.com', phone: '+91 8765432109' },
            { name: 'Rahul Gupta', email: 'rahul@example.com', phone: '+91 7654321098' }
        ];
        
        sampleFriends.forEach(friend => {
            addFriend(friend);
        });
    }
    
    // Add sample group if none exist
    if (groups.length === 0) {
        const friendsList = getFriends();
        if (friendsList.length >= 2) {
            addGroup({
                name: 'Weekend Trip',
                description: 'Goa trip expenses',
                members: [
                    { id: friendsList[0].id, name: friendsList[0].name },
                    { id: friendsList[1].id, name: friendsList[1].name }
                ]
            });
        }
    }
}

function clearAllData() {
    Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
    });
}

function exportData() {
    const data = {
        user: getCurrentUser(),
        friends: getFriends(),
        groups: getGroups(),
        expenses: getExpenses(),
        settlements: getSettlements(),
        exportedAt: getCurrentTimestamp()
    };
    
    return JSON.stringify(data, null, 2);
}

function importData(jsonData) {
    try {
        const data = JSON.parse(jsonData);
        
        if (data.user) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
        if (data.friends) localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(data.friends));
        if (data.groups) localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(data.groups));
        if (data.expenses) localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(data.expenses));
        if (data.settlements) localStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify(data.settlements));
        
        return true;
    } catch (e) {
        console.error('Error importing data:', e);
        return false;
    }
}

// ===== VALIDATION FUNCTIONS =====

function validateFriend(friend) {
    if (!friend.name || friend.name.trim().length === 0) {
        return { valid: false, error: 'Friend name is required' };
    }
    
    if (friend.name.trim().length > 50) {
        return { valid: false, error: 'Friend name is too long' };
    }
    
    return { valid: true };
}

function validateGroup(group) {
    if (!group.name || group.name.trim().length === 0) {
        return { valid: false, error: 'Group name is required' };
    }
    
    if (group.name.trim().length > 50) {
        return { valid: false, error: 'Group name is too long' };
    }
    
    if (!group.members || group.members.length === 0) {
        return { valid: false, error: 'At least one member is required' };
    }
    
    return { valid: true };
}

function validateExpense(expense) {
    if (!expense.description || expense.description.trim().length === 0) {
        return { valid: false, error: 'Expense description is required' };
    }
    
    if (!expense.amount || expense.amount <= 0) {
        return { valid: false, error: 'Expense amount must be greater than 0' };
    }
    
    if (expense.amount > 1000000) {
        return { valid: false, error: 'Expense amount is too large' };
    }
    
    if (expense.youPaid < 0) {
        return { valid: false, error: 'Amount you paid cannot be negative' };
    }
    
    return { valid: true };
}

// ===== SEARCH AND FILTER FUNCTIONS =====

function searchFriends(query) {
    const friends = getFriends();
    const lowercaseQuery = query.toLowerCase();
    
    return friends.filter(friend => 
        friend.name.toLowerCase().includes(lowercaseQuery) ||
        (friend.email && friend.email.toLowerCase().includes(lowercaseQuery))
    );
}

function searchGroups(query) {
    const groups = getGroups();
    const lowercaseQuery = query.toLowerCase();
    
    return groups.filter(group => 
        group.name.toLowerCase().includes(lowercaseQuery) ||
        (group.description && group.description.toLowerCase().includes(lowercaseQuery))
    );
}

function searchExpenses(query) {
    const expenses = getExpenses();
    const lowercaseQuery = query.toLowerCase();
    
    return expenses.filter(expense => 
        expense.description.toLowerCase().includes(lowercaseQuery)
    );
}

function filterExpensesByDate(expenses, startDate, endDate) {
    return expenses.filter(expense => {
        const expenseDate = new Date(expense.createdAt);
        return expenseDate >= startDate && expenseDate <= endDate;
    });
}

function filterExpensesByAmount(expenses, minAmount, maxAmount) {
    return expenses.filter(expense => 
        expense.amount >= minAmount && expense.amount <= maxAmount
    );
}

// ===== STATISTICS FUNCTIONS =====

function getExpenseStatistics() {
    const expenses = getExpenses();
    
    if (expenses.length === 0) {
        return {
            totalExpenses: 0,
            totalAmount: 0,
            averageAmount: 0,
            expensesThisMonth: 0,
            amountThisMonth: 0
        };
    }
    
    const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const averageAmount = totalAmount / expenses.length;
    
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const thisMonthExpenses = expenses.filter(expense => {
        const expenseDate = new Date(expense.createdAt);
        return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
    });
    
    const amountThisMonth = thisMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    
    return {
        totalExpenses: expenses.length,
        totalAmount: Math.round(totalAmount * 100) / 100,
        averageAmount: Math.round(averageAmount * 100) / 100,
        expensesThisMonth: thisMonthExpenses.length,
        amountThisMonth: Math.round(amountThisMonth * 100) / 100
    };
}

function getFriendStatistics(friendId) {
    const expenses = getFriendExpenses(friendId);
    
    if (expenses.length === 0) {
        return {
            totalExpenses: 0,
            totalAmount: 0,
            balance: 0,
            lastExpenseDate: null
        };
    }
    
    const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const balance = calculateFriendBalance(friendId);
    const lastExpense = expenses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    
    return {
        totalExpenses: expenses.length,
        totalAmount: Math.round(totalAmount * 100) / 100,
        balance: balance,
        lastExpenseDate: lastExpense.createdAt
    };
}

// ===== INITIALIZATION =====

// Initialize sample data if this is the first time
document.addEventListener('DOMContentLoaded', function() {
    // Check if user should see onboarding
    if (!isUserLoggedIn() && window.location.pathname.includes('index.html')) {
        window.location.href = 'onboarding.html';
        return;
    }
    
    // Initialize sample data for demo purposes
    if (isUserLoggedIn() && getFriends().length === 0) {
        initializeSampleData();
    }
});

// Make functions available globally
window.splitAppData = {
    // User functions
    getCurrentUser,
    setCurrentUser,
    isUserLoggedIn,
    
    // Friends functions
    getFriends,
    addFriend,
    updateFriend,
    deleteFriend,
    getFriendById,
    
    // Groups functions
    getGroups,
    addGroup,
    updateGroup,
    deleteGroup,
    getGroupById,
    addMemberToGroup,
    removeMemberFromGroup,
    
    // Expenses functions
    getExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    getFriendExpenses,
    getGroupExpenses,
    getRecentExpenses,
    
    // Balance calculations
    calculateFriendBalance,
    calculateGroupBalance,
    calculateMemberBalance,
    calculateGroupMemberBalances,
    calculateTotalOwed,
    calculateTotalOwing,
    
    // Settlement functions
    getSettlements,
    addSettlement,
    settleUpWithFriend,
    settleUpGroup,
    
    // Utility functions
    generateId,
    getCurrentTimestamp,
    validateFriend,
    validateGroup,
    validateExpense,
    
    // Search and filter
    searchFriends,
    searchGroups,
    searchExpenses,
    filterExpensesByDate,
    filterExpensesByAmount,
    
    // Statistics
    getExpenseStatistics,
    getFriendStatistics,
    
    // Data management
    clearAllData,
    exportData,
    importData,
    initializeSampleData
};