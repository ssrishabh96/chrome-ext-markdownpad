/* ============================================================
   MarkdownPad — Engagement Tracker
   Tracks usage patterns locally for analytics.
   Zero external calls. All data stays in chrome.storage.local.
   ============================================================ */

(() => {
  'use strict';

  const ENGAGEMENT_KEY = 'markdownpad_engagement';

  const EngagementTracker = {
    async init() {
      const data = await this.getData();
      
      data.totalSessions = (data.totalSessions || 0) + 1;
      data.lastSession = Date.now();
      
      const today = new Date().toISOString().slice(0, 10);
      if (!data.activeDays) data.activeDays = [];
      if (!data.activeDays.includes(today)) {
        data.activeDays.push(today);
        if (data.activeDays.length > 90) {
          data.activeDays = data.activeDays.slice(-90);
        }
      }
      
      data.weeklyStreak = this.calculateStreak(data.activeDays);
      
      await this.saveData(data);
    },

    async trackEvent(eventName, metadata = {}) {
      const data = await this.getData();
      
      if (!data.events) data.events = {};
      if (!data.events[eventName]) {
        data.events[eventName] = { count: 0, firstSeen: Date.now(), lastSeen: null };
      }
      
      data.events[eventName].count++;
      data.events[eventName].lastSeen = Date.now();
      
      if (!data.discoveredFeatures) data.discoveredFeatures = [];
      if (!data.discoveredFeatures.includes(eventName)) {
        data.discoveredFeatures.push(eventName);
      }
      
      await this.saveData(data);
    },

    calculateStreak(activeDays) {
      if (!activeDays || activeDays.length === 0) return 0;
      
      const sorted = [...activeDays].sort().reverse();
      const today = new Date().toISOString().slice(0, 10);
      
      if (sorted[0] !== today) return 0;
      
      let streak = 1;
      for (let i = 1; i < sorted.length; i++) {
        const prev = new Date(sorted[i - 1]);
        const curr = new Date(sorted[i]);
        const diffDays = Math.round((prev - curr) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) streak++;
        else break;
      }
      
      return streak;
    },

    async getData() {
      const result = await chrome.storage.local.get(ENGAGEMENT_KEY);
      return result[ENGAGEMENT_KEY] || {};
    },

    async saveData(data) {
      await chrome.storage.local.set({ [ENGAGEMENT_KEY]: data });
    },

    async getReport() {
      const data = await this.getData();
      return {
        totalSessions: data.totalSessions || 0,
        activeDays: (data.activeDays || []).length,
        weeklyStreak: data.weeklyStreak || 0,
        discoveredFeatures: (data.discoveredFeatures || []).length,
        events: data.events || {},
        firstUse: data.activeDays?.[0] || null,
        lastUse: data.lastSession ? new Date(data.lastSession).toISOString() : null
      };
    }
  };

  EngagementTracker.init();
  window.EngagementTracker = EngagementTracker;
})();
