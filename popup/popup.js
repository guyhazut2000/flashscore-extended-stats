const checkbox = document.getElementById('enabled');

chrome.storage.sync.get({ enabled: true }, (items) => {
  checkbox.checked = items.enabled !== false;
});

checkbox.addEventListener('change', () => {
  chrome.storage.sync.set({ enabled: checkbox.checked });
});
