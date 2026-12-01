document.addEventListener('DOMContentLoaded', () => {
    // Clean legacy shared storage to prevent old data leaks
    localStorage.removeItem('ultronChats');

    // Initial Splash Loader (Logo + Loading Bar)
    const appLoader = document.getElementById('appLoader');
    const loaderBarFill = document.getElementById('loaderBarFill');
    const loaderPercent = document.getElementById('loaderPercent');
    const loaderStatus = document.getElementById('loaderStatus');

    function runAppLoader() {
        if (!appLoader || !loaderBarFill || !loaderPercent) return;
        let progress = 0;
        const stages = [
            { at: 0, text: 'Initializing workspace...' },
            { at: 35, text: 'Loading Ultron neural core...' },
            { at: 72, text: 'Syncing studio interface...' },
            { at: 95, text: 'Ready' }
        ];

        const timer = setInterval(() => {
            const step = progress < 65 ? 9 : (progress < 90 ? 6 : 5);
            progress = Math.min(100, progress + step);
            loaderBarFill.style.width = `${progress}%`;
            loaderPercent.textContent = `${progress}%`;

            if (loaderStatus) {
                const currentStage = [...stages].reverse().find(s => progress >= s.at);
                if (currentStage) loaderStatus.textContent = currentStage.text;
            }

            if (progress >= 100) {
                clearInterval(timer);
                setTimeout(() => {
                    appLoader.classList.add('hidden');
                    setTimeout(() => {
                        appLoader.style.display = 'none';
                        if (window.innerWidth > 768 && chatInput) {
                            chatInput.focus();
                        }
                    }, 460);
                }, 220);
            }
        }, 55);
    }

    runAppLoader();

    // DOM Elements
    const chatInput = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const chatForm = document.getElementById('chatForm');
    const chatContainer = document.getElementById('chatContainer');
    const welcomePopup = document.getElementById('welcomePopup');
    const startChatBtn = document.getElementById('startChatBtn');
    const newChatBtn = document.getElementById('newChatBtn');
    const historyList = document.getElementById('historyList');
    const chatHeaderTitle = document.getElementById('chatHeaderTitle');
    const shareChatBtn = document.getElementById('shareChatBtn');
    const exportChatBtn = document.getElementById('exportChatBtn');
    const clearChatBtn = document.getElementById('clearChatBtn');
    const toastNotification = document.getElementById('toastNotification');
    const toastMessage = document.getElementById('toastMessage');
    
    // Mobile Navigation Elements
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const sidebar = document.querySelector('.sidebar');

    // Auth Elements
    const userInfoBtn = document.getElementById('userInfoBtn');
    const userGlassCard = document.getElementById('userGlassCard');
    const authModal = document.getElementById('authModal');
    const closeAuthBtn = document.getElementById('closeAuthBtn');
    const tabSignIn = document.getElementById('tabSignIn');
    const tabSignUp = document.getElementById('tabSignUp');
    const signInForm = document.getElementById('signInForm');
    const signUpForm = document.getElementById('signUpForm');
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userRoleDisplay = document.getElementById('userRoleDisplay');
    const userAvatar = document.getElementById('userAvatar');
    const logoutBtn = document.getElementById('logoutBtn');
    const signInPromptBtn = document.getElementById('signInPromptBtn');

    // State
    let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
    let chats = [];
    let currentChatId = null;
    let currentMessages = [];

    // Toast Notification Helper
    function showToast(msg) {
        if (toastNotification && toastMessage) {
            toastMessage.textContent = msg;
            toastNotification.classList.add('show');
            setTimeout(() => {
                toastNotification.classList.remove('show');
            }, 3500);
        } else {
            alert(msg);
        }
    }

    // Mobile Sidebar Helper Functions
    function closeMobileSidebar() {
        if (sidebar) sidebar.classList.remove('open');
        if (sidebarOverlay) sidebarOverlay.classList.remove('show');
    }

    function toggleMobileSidebar() {
        if (sidebar) sidebar.classList.toggle('open');
        if (sidebarOverlay) sidebarOverlay.classList.toggle('show');
    }

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', toggleMobileSidebar);
    }
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', closeMobileSidebar);
    }

    // Helper to get strict, user-isolated localStorage key
    function getUserStorageKey() {
        if (currentUser && currentUser.email) {
            const cleanEmail = currentUser.email.toLowerCase().trim().replace(/[^a-z0-9]/gi, '_');
            return 'ultronChats_usr_' + cleanEmail;
        }
        return 'ultronChats_guest_session';
    }

    // Load User-Isolated Chat History
    function loadUserChats() {
        currentChatId = null;
        currentMessages = [];
        chatContainer.innerHTML = '';

        const key = getUserStorageKey();
        const stored = localStorage.getItem(key);
        
        if (stored) {
            try {
                chats = JSON.parse(stored);
            } catch (e) {
                chats = [];
            }
        } else {
            chats = [];
        }
        
        if (chats.length > 0) {
            loadChat(chats[0].id);
        } else {
            startNewChat();
        }
        renderHistory();
    }

    // Robust Unicode-safe Base64 Encoding & Decoding for Shared URLs
    function encodeSharePayload(payload) {
        const jsonStr = JSON.stringify(payload);
        const base64 = btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (match, p1) => {
            return String.fromCharCode('0x' + p1);
        }));
        return encodeURIComponent(base64);
    }

    function decodeSharePayload(encodedStr) {
        if (!encodedStr) return null;
        try {
            const rawBase64 = decodeURIComponent(encodedStr);
            const percentEncoded = Array.prototype.map.call(atob(rawBase64), (c) => {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join('');
            const jsonStr = decodeURIComponent(percentEncoded);
            return JSON.parse(jsonStr);
        } catch (e) {
            console.warn("Primary decode error, trying fallback...", e);
            try {
                const sanitized = decodeURIComponent(encodedStr).replace(/ /g, '+');
                const jsonStr = decodeURIComponent(escape(atob(sanitized)));
                return JSON.parse(jsonStr);
            } catch (e2) {
                console.error("Secondary decode error:", e2);
                return null;
            }
        }
    }

    // Parse & Display Shared Conversation from URL Parameters
    function checkSharedUrlParam() {
        const urlParams = new URLSearchParams(window.location.search);
        let sharedData = urlParams.get('share');
        
        if (!sharedData && window.location.hash) {
            const hashParams = new URLSearchParams(window.location.hash.substring(1));
            sharedData = hashParams.get('share');
        }

        if (sharedData) {
            const payload = decodeSharePayload(sharedData);
            if (payload && payload.messages && Array.isArray(payload.messages)) {
                currentChatId = 'shared_' + Date.now();
                currentMessages = [...payload.messages];
                chatHeaderTitle.textContent = payload.title || "Shared Conversation";
                
                chatContainer.innerHTML = '';

                // Insert Shared Conversation Banner
                const bannerDiv = document.createElement('div');
                bannerDiv.className = 'shared-conversation-banner';
                bannerDiv.id = 'sharedBanner';
                bannerDiv.innerHTML = `
                    <div class="banner-info">
                        <i class="fa-solid fa-share-nodes"></i>
                        <span>Viewing a shared conversation</span>
                    </div>
                    <button class="primary-btn exit-share-btn" id="exitShareBtn">
                        <i class="fa-solid fa-plus"></i> Start My Own Chat
                    </button>
                `;
                chatContainer.appendChild(bannerDiv);

                // Render Shared Messages ONLY
                currentMessages.forEach(msg => {
                    if (msg.role === 'user') {
                        addUserMessageToDOM(msg.content);
                    } else if (msg.role === 'assistant') {
                        addAIMessageToDOM(msg.content);
                    }
                });

                // Attach Exit Share Mode button listener
                setTimeout(() => {
                    const exitShareBtn = document.getElementById('exitShareBtn');
                    if (exitShareBtn) {
                        exitShareBtn.addEventListener('click', () => {
                            window.history.replaceState({}, document.title, window.location.pathname);
                            loadUserChats();
                            showToast("Exited shared view. Started a new chat.");
                        });
                    }
                }, 50);

                welcomePopup.classList.remove('show');
                showToast("Viewing shared conversation!");
                renderHistory();
                return true;
            }
        }
        return false;
    }

    // Initialize UI and User Chats
    updateAuthUI();
    if (!checkSharedUrlParam()) {
        loadUserChats();
    }

    // --- Firebase Auth Observer & UI ---
    if (typeof auth !== 'undefined' && auth) {
        auth.onAuthStateChanged((user) => {
            currentMessages = [];
            currentChatId = null;

            if (user) {
                currentUser = {
                    uid: user.uid,
                    name: user.displayName || user.email.split('@')[0],
                    email: user.email
                };
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
            } else {
                currentUser = null;
                localStorage.removeItem('currentUser');
            }
            updateAuthUI();
            if (!checkSharedUrlParam()) {
                loadUserChats();
            }
        });
    }

    const authErrorBanner = document.getElementById('authErrorBanner');

    function showAuthError(msg) {
        if (authErrorBanner) {
            authErrorBanner.textContent = msg;
            authErrorBanner.style.display = 'block';
        } else {
            alert(msg);
        }
    }

    function clearAuthError() {
        if (authErrorBanner) {
            authErrorBanner.textContent = '';
            authErrorBanner.style.display = 'none';
        }
    }

    function openAuthModal() {
        clearAuthError();
        closeMobileSidebar();
        authModal.style.display = 'flex';
        setTimeout(() => {
            authModal.style.visibility = 'visible';
            authModal.style.opacity = '1';
        }, 10);
    }

    function closeAuthModal() {
        clearAuthError();
        authModal.style.opacity = '0';
        authModal.style.visibility = 'hidden';
        setTimeout(() => {
            authModal.style.display = 'none';
        }, 300);
    }

    userInfoBtn.addEventListener('click', () => {
        if (!currentUser) {
            openAuthModal();
        }
    });

    signInPromptBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openAuthModal();
    });

    closeAuthBtn.addEventListener('click', closeAuthModal);

    tabSignIn.addEventListener('click', () => {
        clearAuthError();
        tabSignIn.classList.add('active');
        tabSignUp.classList.remove('active');
        signInForm.style.display = 'flex';
        signUpForm.style.display = 'none';
    });

    tabSignUp.addEventListener('click', () => {
        clearAuthError();
        tabSignUp.classList.add('active');
        tabSignIn.classList.remove('active');
        signUpForm.style.display = 'flex';
        signInForm.style.display = 'none';
    });

    signInForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAuthError();
        const email = document.getElementById('signInEmail').value.trim();
        const password = document.getElementById('signInPassword').value;
        const signInBtn = document.getElementById('signInBtnSubmit');

        if (typeof auth !== 'undefined' && auth && typeof firebaseConfig !== 'undefined' && firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY') {
            try {
                if (signInBtn) signInBtn.disabled = true;
                currentMessages = [];
                currentChatId = null;
                await auth.signInWithEmailAndPassword(email, password);
                closeAuthModal();
            } catch (err) {
                console.error("Firebase Sign In Error:", err);
                let message = "Failed to sign in. Please check your credentials.";
                if (err.code === 'auth/invalid-email') message = "Invalid email format.";
                else if (err.code === 'auth/user-not-found') message = "No user found with this email.";
                else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') message = "Incorrect password or credentials.";
                showAuthError(message);
            } finally {
                if (signInBtn) signInBtn.disabled = false;
            }
        } else {
            // Local fallback sign-in
            currentMessages = [];
            currentChatId = null;
            const users = JSON.parse(localStorage.getItem('ultronUsers')) || [];
            const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
            if (user) {
                currentUser = user;
            } else {
                const name = email.split('@')[0];
                currentUser = { name: name.charAt(0).toUpperCase() + name.slice(1), email };
                users.push(currentUser);
                localStorage.setItem('ultronUsers', JSON.stringify(users));
            }
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            updateAuthUI();
            loadUserChats();
            closeAuthModal();
        }
    });

    signUpForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAuthError();
        const name = document.getElementById('signUpName').value.trim();
        const email = document.getElementById('signUpEmail').value.trim();
        const password = document.getElementById('signUpPassword').value;
        const signUpBtn = document.getElementById('signUpBtnSubmit');

        if (typeof auth !== 'undefined' && auth && typeof firebaseConfig !== 'undefined' && firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY') {
            try {
                if (signUpBtn) signUpBtn.disabled = true;
                currentMessages = [];
                currentChatId = null;
                const userCredential = await auth.createUserWithEmailAndPassword(email, password);
                if (userCredential.user) {
                    await userCredential.user.updateProfile({ displayName: name });
                }
                closeAuthModal();
            } catch (err) {
                console.error("Firebase Sign Up Error:", err);
                let message = "Failed to create account.";
                if (err.code === 'auth/email-already-in-use') message = "An account with this email already exists.";
                else if (err.code === 'auth/invalid-email') message = "Invalid email address.";
                else if (err.code === 'auth/weak-password') message = "Password must be at least 6 characters.";
                showAuthError(message);
            } finally {
                if (signUpBtn) signUpBtn.disabled = false;
            }
        } else {
            // Local fallback sign-up
            currentMessages = [];
            currentChatId = null;
            const users = JSON.parse(localStorage.getItem('ultronUsers')) || [];
            if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
                showAuthError("An account with this email already exists!");
                return;
            }
            const newUser = { name, email };
            users.push(newUser);
            localStorage.setItem('ultronUsers', JSON.stringify(users));
            currentUser = newUser;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            updateAuthUI();
            loadUserChats();
            closeAuthModal();
        }
    });

    // Dedicated Sign Out Handler
    logoutBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        currentMessages = [];
        currentChatId = null;
        chatContainer.innerHTML = '';
        closeMobileSidebar();

        if (typeof auth !== 'undefined' && auth && auth.currentUser) {
            try {
                await auth.signOut();
            } catch (err) {
                console.warn("Sign out error:", err);
            }
        }
        currentUser = null;
        localStorage.removeItem('currentUser');
        updateAuthUI();
        loadUserChats();
    });

    function updateAuthUI() {
        if (currentUser) {
            userNameDisplay.textContent = currentUser.name || 'User';
            userRoleDisplay.textContent = currentUser.email || 'Pro User';
            userAvatar.innerHTML = `<i class="fa-solid fa-user-check"></i>`;
            logoutBtn.style.display = 'flex';
            signInPromptBtn.style.display = 'none';
        } else {
            userNameDisplay.textContent = 'Guest User';
            userRoleDisplay.textContent = 'Click to Sign In';
            userAvatar.innerHTML = `<i class="fa-solid fa-user"></i>`;
            logoutBtn.style.display = 'none';
            signInPromptBtn.style.display = 'flex';
        }
    }

    // --- Chat & History Logic ---
    startChatBtn.addEventListener('click', () => {
        welcomePopup.classList.remove('show');
        if (currentMessages.length === 0) {
            startNewChat();
        }
        setTimeout(() => chatInput.focus(), 300);
    });

    newChatBtn.addEventListener('click', () => {
        closeMobileSidebar();
        if (window.location.search.includes('share=')) {
            window.history.replaceState({}, document.title, window.location.pathname);
        }
        startNewChat();
    });

    function startNewChat() {
        if (currentMessages.length > 0 && !currentChatId?.startsWith('shared_')) {
            saveCurrentChat();
        }
        currentChatId = Date.now().toString();
        currentMessages = [];
        chatHeaderTitle.textContent = "New Conversation";
        chatContainer.innerHTML = `
            <div class="message-wrapper ai-message-wrapper">
                <div class="message-avatar">
                    <img src="logo.jpg" alt="Ultron AI" class="ai-avatar-img">
                </div>
                <div class="message ai-message">
                    Hello! I am Ultron AI. Starting a new conversation. How can I assist you today?
                </div>
            </div>
        `;
        renderHistory();
    }

    function saveCurrentChat() {
        if (currentMessages.length === 0 || currentChatId?.startsWith('shared_')) return;
        
        let title = "New Chat";
        const firstUserMsg = currentMessages.find(m => m.role === 'user');
        if (firstUserMsg) {
            title = firstUserMsg.content.substring(0, 30) + (firstUserMsg.content.length > 30 ? '...' : '');
        }

        const existingChatIndex = chats.findIndex(c => c.id === currentChatId);
        if (existingChatIndex >= 0) {
            chats[existingChatIndex].messages = currentMessages;
            chats[existingChatIndex].title = title;
        } else {
            chats.unshift({
                id: currentChatId,
                title: title,
                messages: currentMessages,
                timestamp: Date.now()
            });
        }
        localStorage.setItem(getUserStorageKey(), JSON.stringify(chats));
        renderHistory();
    }

    function renderHistory() {
        historyList.innerHTML = '';
        if (chats.length === 0) {
            historyList.innerHTML = '<div class="empty-history-text">No saved conversations yet</div>';
            return;
        }

        chats.forEach(chat => {
            const div = document.createElement('div');
            div.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
            div.dataset.id = chat.id;
            div.innerHTML = `
                <i class="fa-regular fa-message history-icon"></i>
                <span class="history-text" title="${escapeHTML(chat.title)}">${escapeHTML(chat.title)}</span>
                <i class="fa-solid fa-trash delete-chat" title="Delete conversation"></i>
            `;
            
            div.addEventListener('click', (e) => {
                if (e.target.classList.contains('delete-chat')) {
                    e.stopPropagation();
                    deleteChatWithAnimation(div, chat.id);
                } else {
                    closeMobileSidebar();
                    if (window.location.search.includes('share=')) {
                        window.history.replaceState({}, document.title, window.location.pathname);
                    }
                    loadChat(chat.id);
                }
            });
            historyList.appendChild(div);
        });
    }

    function deleteChatWithAnimation(element, id) {
        element.classList.add('deleting');
        setTimeout(() => {
            chats = chats.filter(c => c.id !== id);
            localStorage.setItem(getUserStorageKey(), JSON.stringify(chats));
            
            if (currentChatId === id) {
                if (chats.length > 0) {
                    loadChat(chats[0].id);
                } else {
                    startNewChat();
                }
            } else {
                renderHistory();
            }
        }, 320);
    }

    function loadChat(id) {
        if (currentMessages.length > 0 && currentChatId !== id && currentChatId !== null && !currentChatId?.startsWith('shared_')) {
            saveCurrentChat();
        }
        const chat = chats.find(c => c.id === id);
        if (!chat) return;
        
        currentChatId = chat.id;
        currentMessages = [...chat.messages];
        chatHeaderTitle.textContent = chat.title;
        
        chatContainer.innerHTML = '';
        currentMessages.forEach(msg => {
            if (msg.role === 'user') {
                addUserMessageToDOM(msg.content);
            } else if (msg.role === 'assistant') {
                addAIMessageToDOM(msg.content);
            }
        });
        renderHistory();
        scrollToBottom();
    }

    // Input Handling
    function checkSendButtonState() {
        if (chatInput.value.trim() !== '') {
            sendBtn.disabled = false;
        } else {
            sendBtn.disabled = true;
        }
    }

    chatInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
        checkSendButtonState();
    });

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const messageText = chatInput.value.trim();
        if (messageText === '') return;

        if (!currentChatId || currentChatId.startsWith('shared_')) {
            currentChatId = Date.now().toString();
        }

        addUserMessageToDOM(messageText);
        currentMessages.push({ role: 'user', content: messageText });
        saveCurrentChat();

        chatInput.value = '';
        chatInput.style.height = 'auto';
        checkSendButtonState();

        await fetchAIResponse(messageText);
    });

    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            chatForm.dispatchEvent(new Event('submit'));
        }
    });

    function addUserMessageToDOM(text) {
        const wrapper = document.createElement('div');
        wrapper.className = 'message-wrapper user-message-wrapper';
        wrapper.innerHTML = `
            <div class="message user-message">
                <p>${escapeHTML(text)}</p>
            </div>
            <div class="message-avatar user-icon-avatar">
                <i class="fa-solid fa-user"></i>
            </div>
        `;
        chatContainer.appendChild(wrapper);
        scrollToBottom();
    }

    function addAIMessageToDOM(text) {
        const wrapper = document.createElement('div');
        wrapper.className = 'message-wrapper ai-message-wrapper';
        
        const formattedText = escapeHTML(text).replace(/\n/g, '<br>');

        wrapper.innerHTML = `
            <div class="message-avatar">
                <img src="logo.jpg" alt="Ultron AI" class="ai-avatar-img">
            </div>
            <div class="message ai-message">
                ${formattedText}
            </div>
        `;
        chatContainer.appendChild(wrapper);
        scrollToBottom();
    }

    async function fetchAIResponse(messageText) {
        const loadingWrapper = document.createElement('div');
        loadingWrapper.className = 'message-wrapper ai-message-wrapper';
        loadingWrapper.id = 'loadingIndicator';
        loadingWrapper.innerHTML = `
            <div class="message-avatar">
                <img src="logo.jpg" alt="Ultron AI" class="ai-avatar-img">
            </div>
            <div class="message ai-message">
                <div class="inline-loader">
                    <div class="inline-loader-top">
                        <span class="inline-loader-badge">
                            <img src="logo.jpg" alt="">
                        </span>
                        <span>Ultron is thinking...</span>
                    </div>
                    <div class="inline-loader-track">
                        <div class="inline-loader-bar"></div>
                    </div>
                </div>
            </div>
        `;
        chatContainer.appendChild(loadingWrapper);
        scrollToBottom();

        const history = currentMessages.slice(-10, -1).map(msg => ({
            role: msg.role,
            content: msg.content
        }));

        let aiResponseText = null;
        let lastErrorMessage = '';

        try {
            const apiEndpoint = window.location.protocol === 'file:' ? 'http://localhost:3000/api/chat' : '/api/chat';
            const response = await fetch(apiEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: messageText, history: history })
            });

            if (response.ok) {
                const data = await response.json();
                aiResponseText = data.response;
            } else {
                const errData = await response.json().catch(() => ({}));
                lastErrorMessage = errData.error || response.statusText;
            }
        } catch (err) {
            console.warn("Chat API request failed:", err);
            lastErrorMessage = err.message;
        }

        const loading = document.getElementById('loadingIndicator');
        if (loading) loading.remove();

        if (aiResponseText) {
            addAIMessageToDOM(aiResponseText);
            currentMessages.push({ role: 'assistant', content: aiResponseText });
            saveCurrentChat();
        } else {
            addAIMessageToDOM(`Sorry, unable to reach the AI service (${lastErrorMessage || 'Network error'}). Make sure the server is running with a valid GROQ_API_KEY in .env.`);
        }
    }

    // Header Action Buttons
    if (shareChatBtn) {
        shareChatBtn.addEventListener('click', async () => {
            if (currentMessages.length === 0) {
                showToast("No conversation messages to share yet!");
                return;
            }

            const payload = {
                title: chatHeaderTitle.textContent || "Ultron AI Conversation",
                messages: currentMessages
            };

            try {
                const encodedData = encodeSharePayload(payload);
                const shareUrl = `${window.location.origin}${window.location.pathname}?share=${encodedData}`;

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(shareUrl);
                    showToast("Link copied! Anyone with this link can view this conversation.");
                } else {
                    const tempInput = document.createElement('textarea');
                    tempInput.value = shareUrl;
                    document.body.appendChild(tempInput);
                    tempInput.select();
                    document.execCommand('copy');
                    document.body.removeChild(tempInput);
                    showToast("Link copied! Anyone with this link can view this conversation.");
                }
            } catch (err) {
                console.error("Share error:", err);
                showToast("Failed to copy link. Please try again.");
            }
        });
    }

    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', () => {
            if (confirm("Are you sure you want to clear current messages?")) {
                currentMessages = [];
                chatContainer.innerHTML = `
                    <div class="message-wrapper ai-message-wrapper">
                        <div class="message-avatar">
                            <img src="logo.jpg" alt="Ultron AI" class="ai-avatar-img">
                        </div>
                        <div class="message ai-message">
                            Chat cleared. How else can I assist you?
                        </div>
                    </div>
                `;
                saveCurrentChat();
            }
        });
    }

    if (exportChatBtn) {
        exportChatBtn.addEventListener('click', () => {
            if (currentMessages.length === 0) {
                alert("No messages to export!");
                return;
            }
            let textContent = `Ultron AI Chat Export - ${chatHeaderTitle.textContent}\nDate: ${new Date().toLocaleString()}\n\n`;
            currentMessages.forEach(m => {
                textContent += `[${m.role.toUpperCase()}]: ${m.content}\n\n`;
            });

            const blob = new Blob([textContent], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${chatHeaderTitle.textContent.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_export.txt`;
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    function scrollToBottom() {
        chatContainer.scrollTo({
            top: chatContainer.scrollHeight,
            behavior: 'smooth'
        });
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag])
        );
    }
});
