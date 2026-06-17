// ==========================================================================
// APPLICATION STATE
// ==========================================================================
let state = {
    allReleases: [],
    filteredReleases: [],
    selectedReleaseId: null,
    activeFilter: 'all',
    searchQuery: '',
    includeLinkInTweet: true,
    hasCustomTags: false
};

// SVG Circumference for progress ring
const CIRCLE_RADIUS = 9;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS; // ~56.54

// ==========================================================================
// INITIALIZATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    initElements();
    initEventListeners();
    fetchReleases();
});

// Cache DOM Elements
let el = {};
function initElements() {
    el.refreshBtn = document.getElementById('refresh-btn');
    el.refreshIcon = el.refreshBtn.querySelector('.icon-refresh');
    el.exportCsvBtn = document.getElementById('export-csv-btn');
    el.lastUpdated = document.getElementById('last-updated');
    el.statusText = document.getElementById('status-text');
    el.statusDot = document.querySelector('.status-dot');
    
    el.searchInput = document.getElementById('search-input');
    el.clearSearch = document.getElementById('clear-search');
    el.tagFilters = document.querySelectorAll('.tag-filter');
    
    el.feedList = document.getElementById('feed-list');
    el.loadingState = document.getElementById('loading-state');
    el.errorState = document.getElementById('error-state');
    el.errorMessage = document.getElementById('error-message');
    el.emptyState = document.getElementById('empty-state');
    
    el.retryBtn = document.getElementById('retry-btn');
    el.resetFiltersBtn = document.getElementById('reset-filters-btn');
    
    // Composer Elements
    el.composerEmpty = document.getElementById('composer-empty');
    el.composerActive = document.getElementById('composer-active');
    el.deselectBtn = document.getElementById('deselect-btn');
    
    el.contextBadge = document.getElementById('context-badge');
    el.contextDate = document.getElementById('context-date');
    el.tweetTextarea = document.getElementById('tweet-textarea');
    
    // Composer Helpers
    el.helperShorten = document.getElementById('btn-helper-shorten');
    el.helperTags = document.getElementById('btn-helper-tags');
    el.helperLink = document.getElementById('btn-helper-link');
    
    // Character Counter
    el.charCounter = document.getElementById('char-counter');
    el.charCurrent = document.getElementById('char-current');
    el.charProgress = document.getElementById('char-progress');
    el.charWarning = document.getElementById('char-warning');
    
    // Mockup
    el.mockupText = document.getElementById('mockup-text');
    el.mockupLinkCard = document.getElementById('mockup-link-card');
    el.tweetIntentBtn = document.getElementById('tweet-intent-btn');
    
    // Initialize circular progress ring
    el.charProgress.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE} ${CIRCLE_CIRCUMFERENCE}`;
    el.charProgress.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;
}

function initEventListeners() {
    // Refresh button
    el.refreshBtn.addEventListener('click', () => fetchReleases(true));
    
    // Export CSV button
    el.exportCsvBtn.addEventListener('click', exportToCSV);
    
    // Search input
    el.searchInput.addEventListener('input', handleSearchInput);
    el.clearSearch.addEventListener('click', clearSearchQuery);
    
    // Category filters
    el.tagFilters.forEach(button => {
        button.addEventListener('click', () => {
            setActiveFilter(button.dataset.type);
        });
    });
    
    // Retry & Reset buttons
    el.retryBtn.addEventListener('click', () => fetchReleases(true));
    el.resetFiltersBtn.addEventListener('click', resetFilters);
    
    // Composer Actions
    el.deselectBtn.addEventListener('click', deselectActiveRelease);
    el.tweetTextarea.addEventListener('input', handleTweetTextareaInput);
    
    // Helper buttons
    el.helperShorten.addEventListener('click', handleShortenTweet);
    el.helperTags.addEventListener('click', handleToggleTags);
    el.helperLink.addEventListener('click', handleToggleLink);
    
    // Submit Tweet
    el.tweetIntentBtn.addEventListener('click', launchTweetIntent);
}

// ==========================================================================
// DATA FETCHING & STATE SYNC
// ==========================================================================
async function fetchReleases(forceRefresh = false) {
    showLoading(true);
    updateStatus('Loading...', 'loading');
    
    const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        
        state.allReleases = result.releases;
        
        // Update last checked time
        const checkTime = new Date(result.timestamp * 1000);
        el.lastUpdated.textContent = `Last checked: ${formatTime(checkTime)}`;
        
        updateStatus('Connected', 'green');
        applyFiltersAndSearch();
        updateCategoryCounts();
        
    } catch (error) {
        console.error('Error fetching release notes:', error);
        updateStatus('Offline / Error', 'red');
        showError(error.message || 'Could not reach server.');
    } finally {
        showLoading(false);
    }
}

function showLoading(isLoading) {
    if (isLoading) {
        el.refreshIcon.classList.add('spinning');
        el.refreshBtn.disabled = true;
        el.exportCsvBtn.disabled = true;
        el.loadingState.style.display = 'flex';
        el.feedList.style.display = 'none';
        el.errorState.style.display = 'none';
        el.emptyState.style.display = 'none';
    } else {
        el.refreshIcon.classList.remove('spinning');
        el.refreshBtn.disabled = false;
        el.exportCsvBtn.disabled = false;
        el.loadingState.style.display = 'none';
    }
}

function showError(msg) {
    el.errorMessage.textContent = msg;
    el.errorState.style.display = 'flex';
    el.feedList.style.display = 'none';
    el.loadingState.style.display = 'none';
    el.emptyState.style.display = 'none';
}

function updateStatus(text, dotClass) {
    el.statusText.textContent = text;
    el.statusDot.className = `status-dot ${dotClass}`;
}

// ==========================================================================
// FILTERING & RENDERING
// ==========================================================================
function handleSearchInput(e) {
    state.searchQuery = e.target.value;
    
    if (state.searchQuery.length > 0) {
        el.clearSearch.style.display = 'flex';
    } else {
        el.clearSearch.style.display = 'none';
    }
    
    applyFiltersAndSearch();
}

function clearSearchQuery() {
    el.searchInput.value = '';
    state.searchQuery = '';
    el.clearSearch.style.display = 'none';
    applyFiltersAndSearch();
}

function setActiveFilter(type) {
    state.activeFilter = type;
    
    el.tagFilters.forEach(button => {
        if (button.dataset.type === type) {
            button.classList.add('active');
        } else {
            button.classList.remove('active');
        }
    });
    
    applyFiltersAndSearch();
}

function resetFilters() {
    clearSearchQuery();
    setActiveFilter('all');
}

function applyFiltersAndSearch() {
    let results = state.allReleases;
    
    // 1. Filter by category
    if (state.activeFilter !== 'all') {
        if (state.activeFilter === 'Other') {
            const definedTypes = ['Feature', 'Issue', 'Change', 'Deprecation'];
            results = results.filter(item => !definedTypes.includes(item.type));
        } else {
            results = results.filter(item => item.type === state.activeFilter);
        }
    }
    
    // 2. Filter by search query
    if (state.searchQuery.trim().length > 0) {
        const query = state.searchQuery.toLowerCase().trim();
        results = results.filter(item => {
            return item.date.toLowerCase().includes(query) ||
                   item.type.toLowerCase().includes(query) ||
                   item.text_description.toLowerCase().includes(query);
        });
    }
    
    state.filteredReleases = results;
    renderFeed();
}

function updateCategoryCounts() {
    const counts = {
        all: state.allReleases.length,
        Feature: 0,
        Issue: 0,
        Change: 0,
        Deprecation: 0,
        Other: 0
    };
    
    const definedTypes = ['Feature', 'Issue', 'Change', 'Deprecation'];
    
    state.allReleases.forEach(item => {
        if (definedTypes.includes(item.type)) {
            counts[item.type]++;
        } else {
            counts['Other']++;
        }
    });
    
    document.getElementById('count-all').textContent = counts.all;
    document.getElementById('count-feature').textContent = counts.Feature;
    document.getElementById('count-issue').textContent = counts.Issue;
    document.getElementById('count-change').textContent = counts.Change;
    document.getElementById('count-deprecation').textContent = counts.Deprecation;
    document.getElementById('count-other').textContent = counts.Other;
}

function renderFeed() {
    el.feedList.innerHTML = '';
    
    if (state.filteredReleases.length === 0) {
        el.feedList.style.display = 'none';
        el.emptyState.style.display = 'flex';
        return;
    }
    
    el.emptyState.style.display = 'none';
    el.feedList.style.display = 'grid';
    
    state.filteredReleases.forEach(item => {
        const card = createCardElement(item);
        el.feedList.appendChild(card);
    });
    
    // Refresh lucide icons for newly created items
    lucide.createIcons();
}

function createCardElement(item) {
    const card = document.createElement('div');
    card.className = 'release-card';
    card.id = `card-${item.id}`;
    if (state.selectedReleaseId === item.id) {
        card.classList.add('selected');
    }
    
    const badgeClass = `badge-${item.type.toLowerCase()}`;
    const cleanBadge = ['feature', 'issue', 'change', 'deprecation'].includes(item.type.toLowerCase()) ? badgeClass : 'badge-other';
    
    card.innerHTML = `
        <div class="card-header">
            <div class="card-meta">
                <span class="badge ${cleanBadge}">${item.type}</span>
                <span class="card-date">${item.date}</span>
            </div>
            <div class="select-indicator">
                <i data-lucide="check"></i>
            </div>
        </div>
        <div class="card-content">
            ${item.description}
        </div>
        <div class="card-actions">
            <button class="btn-card-copy" title="Copy release notes to clipboard">
                <i data-lucide="copy"></i>
                <span>Copy</span>
            </button>
            <button class="btn-card-tweet" title="Load this release into the tweet composer">
                <i data-lucide="twitter"></i>
                <span>Prepare Tweet</span>
            </button>
        </div>
    `;
    
    // Add Event Listeners
    // Clicking card selects it
    card.addEventListener('click', (e) => {
        // If they click on an anchor link inside card, let them browse the link
        if (e.target.tagName === 'A') {
            return;
        }
        selectRelease(item);
    });
    
    // Copy button
    const cardCopyBtn = card.querySelector('.btn-card-copy');
    cardCopyBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // prevent card selection
        copyReleaseToClipboard(item, cardCopyBtn);
    });
    
    // Quick Tweet button
    const cardTweetBtn = card.querySelector('.btn-card-tweet');
    cardTweetBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // prevent card double toggle
        selectRelease(item);
        // Scroll composer into view on mobile
        if (window.innerWidth <= 1024) {
            el.composerActive.scrollIntoView({ behavior: 'smooth' });
        }
    });
    
    return card;
}

// ==========================================================================
// COMPOSER & TWEET LOGIC
// ==========================================================================
function selectRelease(item) {
    // If clicking same card already selected, deselect it
    if (state.selectedReleaseId === item.id) {
        deselectActiveRelease();
        return;
    }
    
    // Update State
    state.selectedReleaseId = item.id;
    state.includeLinkInTweet = true;
    state.hasCustomTags = false;
    
    // Update Visual Selection class in feed
    document.querySelectorAll('.release-card').forEach(card => {
        card.classList.remove('selected');
    });
    const cardEl = document.getElementById(`card-${item.id}`);
    if (cardEl) {
        cardEl.classList.add('selected');
    }
    
    // Populate Composer Details
    const badgeClass = `badge-${item.type.toLowerCase()}`;
    const cleanBadge = ['feature', 'issue', 'change', 'deprecation'].includes(item.type.toLowerCase()) ? badgeClass : 'badge-other';
    
    el.contextBadge.className = `badge ${cleanBadge}`;
    el.contextBadge.textContent = item.type;
    el.contextDate.textContent = item.date;
    
    // Set text and update
    const initialText = generateDefaultTweetText(item);
    el.tweetTextarea.value = initialText;
    
    // Update link helper button styling
    updateHelperButtonStates();
    
    // Trigger textarea rendering & calculations
    handleTweetTextareaInput();
    
    // Toggle Panels
    el.composerEmpty.style.display = 'none';
    el.composerActive.style.display = 'flex';
}

function deselectActiveRelease() {
    state.selectedReleaseId = null;
    
    document.querySelectorAll('.release-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    el.composerActive.style.display = 'none';
    el.composerEmpty.style.display = 'flex';
}

function generateDefaultTweetText(item) {
    const typeTag = item.type.toUpperCase();
    const dateTag = item.date;
    const desc = item.text_description;
    
    const prefix = `📢 BigQuery Update: ${typeTag} (${dateTag})\n\n`;
    
    let linkPart = '';
    if (state.includeLinkInTweet && item.link) {
        linkPart = `\n\nLink: ${item.link}`;
    }
    
    let tagsPart = '';
    if (state.hasCustomTags) {
        tagsPart = `\n#BigQuery #GoogleCloud`;
    }
    
    const extraLength = prefix.length + linkPart.length + tagsPart.length;
    const availableLength = 280 - extraLength;
    
    let body = desc;
    if (body.length > availableLength) {
        // Truncate to fit
        body = body.substring(0, availableLength - 3) + '...';
    }
    
    return `${prefix}${body}${linkPart}${tagsPart}`;
}

function handleTweetTextareaInput() {
    const text = el.tweetTextarea.value;
    const len = text.length;
    
    // Update character counters
    el.charCurrent.textContent = len;
    
    // Update progress ring
    const percentage = Math.min(len / 280, 1.0);
    const strokeOffset = CIRCLE_CIRCUMFERENCE - (percentage * CIRCLE_CIRCUMFERENCE);
    el.charProgress.style.strokeDashoffset = strokeOffset;
    
    // Color warnings
    if (len > 280) {
        el.charCounter.className = 'char-counter danger';
        el.charProgress.style.stroke = 'var(--color-issue)';
        el.charWarning.style.display = 'flex';
        el.tweetIntentBtn.classList.add('btn-secondary');
        el.tweetIntentBtn.classList.remove('btn-tweet');
    } else {
        el.charWarning.style.display = 'none';
        el.tweetIntentBtn.classList.add('btn-tweet');
        el.tweetIntentBtn.classList.remove('btn-secondary');
        
        if (len >= 250) {
            el.charCounter.className = 'char-counter warning';
            el.charProgress.style.stroke = 'var(--color-change)';
        } else {
            el.charCounter.className = 'char-counter';
            el.charProgress.style.stroke = 'var(--primary-color)';
        }
    }
    
    // Update Live X/Twitter Preview Mockup
    updateTweetMockupPreview(text);
}

function updateTweetMockupPreview(text) {
    // Escape and format text (URLs, Hashtags)
    let escapedText = escapeHtml(text);
    
    // Format hashtags
    escapedText = escapedText.replace(/(#\w+)/g, '<span class="highlight-hashtag">$1</span>');
    
    // Format links
    escapedText = escapedText.replace(/(https?:\/\/[^\s]+)/g, '<span class="highlight-link">$1</span>');
    
    el.mockupText.innerHTML = escapedText;
    
    // Toggle mockup link preview card
    const activeRelease = getSelectedRelease();
    if (activeRelease && state.includeLinkInTweet) {
        el.mockupLinkCard.style.display = 'flex';
        // Match the domain or specific release details if needed
    } else {
        el.mockupLinkCard.style.display = 'none';
    }
}

function updateHelperButtonStates() {
    // Link Toggle Helper Button styling
    if (state.includeLinkInTweet) {
        el.helperLink.classList.add('active');
        el.helperLink.innerHTML = `<i data-lucide="link"></i> Remove Link`;
    } else {
        el.helperLink.classList.remove('active');
        el.helperLink.innerHTML = `<i data-lucide="link-2"></i> Add Link`;
    }
    
    // Hashtags Helper Button styling
    if (state.hasCustomTags) {
        el.helperTags.classList.add('active');
        el.helperTags.innerHTML = `<i data-lucide="hash"></i> Remove Tags`;
    } else {
        el.helperTags.classList.remove('active');
        el.helperTags.innerHTML = `<i data-lucide="hash"></i> Add Tags`;
    }
    
    // Refresh icons since we edited innerHTML
    lucide.createIcons();
}

// ==========================================================================
// TWEET ACTIONS & HELPERS
// ==========================================================================
function getSelectedRelease() {
    return state.allReleases.find(r => r.id === state.selectedReleaseId);
}

function handleToggleLink() {
    const item = getSelectedRelease();
    if (!item) return;
    
    state.includeLinkInTweet = !state.includeLinkInTweet;
    updateHelperButtonStates();
    
    // Regenerate tweet
    el.tweetTextarea.value = generateDefaultTweetText(item);
    handleTweetTextareaInput();
}

function handleToggleTags() {
    const item = getSelectedRelease();
    if (!item) return;
    
    state.hasCustomTags = !state.hasCustomTags;
    updateHelperButtonStates();
    
    // Regenerate tweet
    el.tweetTextarea.value = generateDefaultTweetText(item);
    handleTweetTextareaInput();
}

function handleShortenTweet() {
    const item = getSelectedRelease();
    if (!item) return;
    
    const text = el.tweetTextarea.value;
    if (text.length <= 280) {
        return; // No need to shorten
    }
    
    // If it's too long, let's reset it back to default which automatically handles fitting!
    el.tweetTextarea.value = generateDefaultTweetText(item);
    handleTweetTextareaInput();
}

function launchTweetIntent() {
    const text = el.tweetTextarea.value;
    if (!text.trim()) return;
    
    // Construct X intent link
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
}

// ==========================================================================
// UTILITY FUNCTIONS
// ==========================================================================
function formatTime(date) {
    let hours = date.getHours();
    let minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    minutes = minutes < 10 ? '0' + minutes : minutes;
    
    const timeStr = hours + ':' + minutes + ' ' + ampm;
    return `${date.toLocaleDateString()} ${timeStr}`;
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

// ==========================================================================
// NEW UTILITY FEATURES: CLIPBOARD COPY & CSV EXPORT
// ==========================================================================
async function copyReleaseToClipboard(item, buttonEl) {
    const textToCopy = `BigQuery Release Note - ${item.date} [${item.type.toUpperCase()}]\n` +
                       `--------------------------------------------------\n` +
                       `${item.text_description}\n\n` +
                       `Link: ${item.link || ''}`;
                       
    try {
        await navigator.clipboard.writeText(textToCopy);
        
        const spanEl = buttonEl.querySelector('span');
        const iconEl = buttonEl.querySelector('i');
        const originalText = spanEl.textContent;
        
        spanEl.textContent = 'Copied!';
        buttonEl.classList.add('copied');
        if (iconEl) {
            iconEl.setAttribute('data-lucide', 'check');
            lucide.createIcons();
        }
        
        setTimeout(() => {
            spanEl.textContent = originalText;
            buttonEl.classList.remove('copied');
            if (iconEl) {
                iconEl.setAttribute('data-lucide', 'copy');
                lucide.createIcons();
            }
        }, 2000);
    } catch (err) {
        console.error('Failed to copy text: ', err);
        alert('Could not copy to clipboard. Please copy manually.');
    }
}

function exportToCSV() {
    if (state.filteredReleases.length === 0) {
        alert("No release notes found to export.");
        return;
    }
    
    const headers = ["ID", "Date", "Type", "Text Description", "Link"];
    
    const rows = state.filteredReleases.map(item => [
        item.id,
        item.date,
        item.type,
        item.text_description,
        item.link || ""
    ]);
    
    const escapeCSV = (val) => {
        if (val === null || val === undefined) return '';
        let str = String(val);
        str = str.replace(/"/g, '""');
        if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
            str = `"${str}"`;
        }
        return str;
    };
    
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\r\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    let filename = 'bigquery_release_notes';
    if (state.activeFilter !== 'all') {
        filename += `_${state.activeFilter.toLowerCase()}`;
    }
    if (state.searchQuery.trim()) {
        const cleanQuery = state.searchQuery.toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
        filename += `_search_${cleanQuery}`;
    }
    const dateStr = new Date().toISOString().slice(0, 10);
    filename += `_${dateStr}.csv`;
    
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
