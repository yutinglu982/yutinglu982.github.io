(() => {
  "use strict";

  const limit = 3;
  const savedKey = "colorOfTheDay.memorySelection";
  const draftKey = "colorOfTheDay.memoryDraft";

  function read(storage, key) {
    try {
      const { colors } = JSON.parse(window[storage].getItem(key)) || {};
      if (!Array.isArray(colors)) return null;
      const seen = new Set();
      return colors.filter(item => {
        if (!/^#[0-9a-f]{6}$/i.test(item?.color) || seen.has(item.bubbleId)) return false;
        if (item.bubbleId) seen.add(item.bubbleId);
        return true;
      }).slice(0, limit);
    } catch (error) {
      return null;
    }
  }

  window.ColorDay.memoryColors = {
    limit, savedKey, draftKey,
    readSaved: () => read("localStorage", savedKey) || [],
    readDraft: () => read("sessionStorage", draftKey)
  };
})();
