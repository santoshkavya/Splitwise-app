// ===== MAIN APPLICATION JAVASCRIPT =====

// ===== GLOBAL VARIABLES =====
let currentUser = null;
let toast = null;

// ===== NAVIGATION FUNCTIONS =====

function navigateTo(page) {
    window.location.href = page;
}

function goBack() {
    window.history.back();
}

// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Check user authentication
    currentUser = getCurrentUser();
    
    // Redirect to onboarding if not logged in and not on onboarding page
    if (!currentUser && !window.location.pathname.includes('onboarding.html')) {
        navigateTo('onboarding.html');
        return;
    }
    
    // Initialize page-specific functionality
    const currentPage = getCurrentPageName();
    
    switch(currentPage) {
        case 'index.html':
            initializeHomePage();
            break;
        case 'friends.html':
            initializeFriendsPage();
            break;
        case 'friend-detail.html':
            initializeFriendDetailPage();
            break;
        case 'groups.html':
            initializeGroupsPage();
            break;
        case 'group-detail.html':
            initializeGroupDetailPage();
            break;
    }
}

function getCurrentPageName() {
    const path = window.location.pathname;
    return path.substring(path.lastIndexOf('/') + 1) || 'index.html';
}

// ===== HOME PAGE FUNCTIONS =====

function initializeHomePage() {
    loadHomeData();
    setupHomeEventListeners();
}

function loadHomeData() {
    updateBalanceSummary();
    loadRecentExpenses();
    loadFriendsOverview();
    loadGroupsOverview();
    populateExpenseFormOptions();
}

function updateBalanceSummary() {
    const totalOwed = calculateTotalOwed();
    const totalOwing = calculateTotalOwing();
    
    const owedElement = document.getElementById('totalOwed');
    const owingElement = document.getElementById('totalOwing');
    
    if (owedElement) {
        owedElement.textContent = `₹${totalOwed}`;
    }
    
    if (owingElement) {
        owingElement.textContent = `₹${totalOwing}`;
    }
}

function loadRecentExpenses() {
    const recentExpenses = getRecentExpenses(5);
    const container = document.getElementById('recentExpenses');
    
    if (!container) return;
    
    if (recentExpenses.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No recent expenses</p>
                <button class="btn-primary" onclick="showAddExpenseModal()">Add First Expense</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = recentExpenses.map(expense => {
        const date = new Date(expense.createdAt).toLocaleDateString();
        let description = expense.description;
        
        if (expense.type === 'friend') {
            const friend = getFriendById(expense.splitWith);
            description += ` (with ${friend ? friend.name : 'Unknown'})`;
        } else if (expense.type === 'group') {
            const group = getGroupById(expense.groupId);
            description += ` (${group ? group.name : 'Unknown Group'})`;
        }
        
        return `
            <div class="expense-item ${expense.settled ? 'settled' : ''}">
                <div class="expense-info">
                    <h4>${description}</h4>
                    <p class="expense-date">${date}</p>
                </div>
                <div class="expense-amount">₹${expense.amount}</div>
            </div>
        `;
    }).join('');
}

function loadFriendsOverview() {
    const friends = getFriends().slice(0, 6); // Show only first 6
    const container = document.getElementById('friendsOverview');
    
    if (!container) return;
    
    if (friends.length === 0) {
        container.innerHTML = `
            <div class="empty-overview">
                <p>No friends added yet</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = friends.map(friend => {
        const balance = calculateFriendBalance(friend.id);
        let balanceText = 'Settled';
        let balanceClass = 'neutral';
        
        if (balance > 0) {
            balanceText = `Owes ₹${balance}`;
            balanceClass = 'owes-you';
        } else if (balance < 0) {
            balanceText = `You owe ₹${Math.abs(balance)}`;
            balanceClass = 'you-owe';
        }
        
        return `
            <div class="friend-overview-card" onclick="navigateTo('friend-detail.html?id=${friend.id}')">
                <i class="fas fa-user-circle"></i>
                <h4>${friend.name}</h4>
                <p class="${balanceClass}">${balanceText}</p>
            </div>
        `;
    }).join('');
}

function loadGroupsOverview() {
    const groups = getGroups().slice(0, 6); // Show only first 6
    const container = document.getElementById('groupsOverview');
    
    if (!container) return;
    
    if (groups.length === 0) {
        container.innerHTML = `
            <div class="empty-overview">
                <p>No groups created yet</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = groups.map(group => {
        const memberCount = group.members.length + 1; // +1 for user
        const balance = calculateGroupBalance(group.id);
        let balanceText = 'Settled';
        let balanceClass = 'neutral';
        
        if (balance > 0) {
            balanceText = `You get ₹${balance}`;
            balanceClass = 'owes-you';
        } else if (balance < 0) {
            balanceText = `You owe ₹${Math.abs(balance)}`;
            balanceClass = 'you-owe';
        }
        
        return `
            <div class="group-overview-card" onclick="navigateTo('group-detail.html?id=${group.id}')">
                <i class="fas fa-layer-group"></i>
                <h4>${group.name}</h4>
                <p>${memberCount} members</p>
                <p class="${balanceClass}">${balanceText}</p>
            </div>
        `;
    }).join('');
}

function setupHomeEventListeners() {
    // Add expense form submission
    const expenseForm = document.getElementById('expenseForm');
    if (expenseForm) {
        expenseForm.addEventListener('submit', handleAddExpenseSubmission);
    }
    
    // Expense type change
    const expenseType = document.getElementById('expenseType');
    if (expenseType) {
        expenseType.addEventListener('change', handleExpenseTypeChange);
    }
}

function populateExpenseFormOptions() {
    const expenseType = document.getElementById('expenseType');
    const splitWith = document.getElementById('splitWith');
    
    if (!expenseType || !splitWith) return;
    
    handleExpenseTypeChange(); // Initialize with default selection
}

function handleExpenseTypeChange() {
    const expenseType = document.getElementById('expenseType');
    const splitWith = document.getElementById('splitWith');
    const splitWithLabel = document.getElementById('splitWithLabel');
    
    if (!expenseType || !splitWith || !splitWithLabel) return;
    
    const type = expenseType.value;
    
    if (type === 'friend') {
        splitWithLabel.textContent = 'Select Friend';
        const friends = getFriends();
        
        splitWith.innerHTML = '<option value="">Choose friend...</option>' +
            friends.map(friend => `<option value="${friend.id}">${friend.name}</option>`).join('');
    } else if (type === 'group') {
        splitWithLabel.textContent = 'Select Group';
        const groups = getGroups();
        
        splitWith.innerHTML = '<option value="">Choose group...</option>' +
            groups.map(group => `<option value="${group.id}">${group.name}</option>`).join('');
    }
}

function handleAddExpenseSubmission(e) {
    e.preventDefault();
    
    const description = document.getElementById('expenseDescription').value.trim();
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    const youPaid = parseFloat(document.getElementById('youPaid').value);
    const expenseType = document.getElementById('expenseType').value;
    const splitWith = document.getElementById('splitWith').value;
    
    // Validate input
    const validation = validateExpense({ description, amount, youPaid });
    if (!validation.valid) {
        showToast(validation.error, 'error');
        return;
    }
    
    if (!splitWith) {
        showToast('Please select who to split with', 'error');
        return;
    }
    
    // Create expense object
    let expense = {
        description,
        amount,
        youPaid,
        type: expenseType,
        settled: false
    };
    
    if (expenseType === 'friend') {
        expense.splitWith = splitWith;
        expense.yourShare = amount / 2; // Default equal split
    } else if (expenseType === 'group') {
        expense.groupId = splitWith;
        // For group expenses, we'll need more complex splitting logic
        const group = getGroupById(splitWith);
        const memberCount = group.members.length + 1; // +1 for user
        const sharePerMember = amount / memberCount;
        
        expense.splitData = { user: sharePerMember };
        group.members.forEach(member => {
            expense.splitData[member.id] = sharePerMember;
        });
        expense.paidBy = 'user';
    }
    
    // Add expense
    addExpense(expense);
    
    // Close modal and refresh data
    hideAddExpenseModal();
    loadHomeData();
    
    showToast('Expense added successfully!');
}

// ===== MODAL FUNCTIONS =====

function showAddExpenseModal() {
    populateExpenseFormOptions();
    const modal = document.getElementById('addExpenseModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function hideAddExpenseModal() {
    const modal = document.getElementById('addExpenseModal');
    if (modal) {
        modal.style.display = 'none';
    }
    
    // Reset form
    const form = document.getElementById('expenseForm');
    if (form) {
        form.reset();
    }
}

function showAddFriendModal() {
    const modal = document.getElementById('addFriendModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function hideAddFriendModal() {
    const modal = document.getElementById('addFriendModal');
    if (modal) {
        modal.style.display = 'none';
    }
    
    const form = document.getElementById('addFriendForm');
    if (form) {
        form.reset();
    }
}

function showAddGroupModal() {
    const modal = document.getElementById('addGroupModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function hideAddGroupModal() {
    const modal = document.getElementById('addGroupModal');
    if (modal) {
        modal.style.display = 'none';
    }
    
    const form = document.getElementById('addGroupForm');
    if (form) {
        form.reset();
    }
}

// ===== FRIENDS PAGE FUNCTIONS =====

function initializeFriendsPage() {
    // This will be handled by the friends.html specific code
}

// ===== FRIEND DETAIL PAGE FUNCTIONS =====

function initializeFriendDetailPage() {
    // This will be handled by the friend-detail.html specific code
}

// ===== GROUPS PAGE FUNCTIONS =====

function initializeGroupsPage() {
    // This will be handled by the groups.html specific code
}

// ===== GROUP DETAIL PAGE FUNCTIONS =====

function initializeGroupDetailPage() {
    // This will be handled by the group-detail.html specific code
}

// ===== UTILITY FUNCTIONS =====

function showToast(message, type = 'success') {
    // Remove existing toast
    if (toast) {
        toast.remove();
    }
    
    // Create new toast
    toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    // Add to page
    document.body.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (toast) {
            toast.remove();
            toast = null;
        }
    }, 3000);
}

function formatCurrency(amount) {
    return `₹${Math.abs(amount).toFixed(2)}`;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===== PROFILE & SETTINGS =====

function showProfile() {
    const user = getCurrentUser();
    
    if (!user) {
        navigateTo('onboarding.html');
        return;
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Profile</h3>
                <button class="close-btn" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div style="padding: 1.5rem;">
                <div class="form-group">
                    <label>Name</label>
                    <input type="text" value="${user.name}" readonly>
                </div>
                <div class="form-group">
                    <label>Account Type</label>
                    <input type="text" value="${user.hasAccount ? 'Registered' : 'Guest'}" readonly>
                </div>
                <div class="form-group">
                    <label>Member Since</label>
                    <input type="text" value="${formatDate(user.createdAt)}" readonly>
                </div>
                <div class="modal-actions">
                    <button class="btn-secondary" onclick="exportUserData()">Export Data</button>
                    <button class="btn-secondary" onclick="clearUserData()">Clear All Data</button>
                </div>
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
    document.body.appendChild(modal);
}

function exportUserData() {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `splitapp-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Data exported successfully!');
}

function clearUserData() {
    if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        clearAllData();
        showToast('All data cleared successfully!');
        setTimeout(() => {
            navigateTo('onboarding.html');
        }, 1500);
    }
}

// ===== EVENT LISTENERS =====

// Close modals when clicking outside
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
    }
});

// Handle escape key to close modals
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const visibleModal = document.querySelector('.modal[style*="flex"]');
        if (visibleModal) {
            visibleModal.style.display = 'none';
        }
    }
});

// Handle back button
window.addEventListener('popstate', function(e) {
    // Handle any cleanup needed when navigating back
});

// ===== SEARCH FUNCTIONALITY =====

function setupSearch(inputId, items, displayFunction, searchFunction) {
    const input = document.getElementById(inputId);
    if (!input) return;
    
    const debouncedSearch = debounce((query) => {
        const results = searchFunction(query);
        displayFunction(results);
    }, 300);
    
    input.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (query.length === 0) {
            displayFunction(items); // Show all items
        } else {
            debouncedSearch(query);
        }
    });
}

// ===== ERROR HANDLING =====

window.addEventListener('error', function(e) {
    console.error('Application error:', e.error);
    showToast('An unexpected error occurred', 'error');
});

window.addEventListener('unhandledrejection', function(e) {
    console.error('Unhandled promise rejection:', e.reason);
    showToast('An unexpected error occurred', 'error');
});

// ===== OFFLINE SUPPORT =====

window.addEventListener('online', function() {
    showToast('You are back online');
});

window.addEventListener('offline', function() {
    showToast('You are now offline', 'warning');
});

// ===== MAKE FUNCTIONS AVAILABLE GLOBALLY =====

window.splitAppUI = {
    // Navigation
    navigateTo,
    goBack,
    
    // Modals
    showAddExpenseModal,
    hideAddExpenseModal,
    showAddFriendModal,
    hideAddFriendModal,
    showAddGroupModal,
    hideAddGroupModal,
    
    // Utilities
    showToast,
    formatCurrency,
    formatDate,
    formatDateTime,
    
    // Profile
    showProfile,
    exportUserData,
    clearUserData,
    
    // Data loading
    updateBalanceSummary,
    loadRecentExpenses,
    loadFriendsOverview,
    loadGroupsOverview
};