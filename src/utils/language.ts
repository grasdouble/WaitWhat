export type Language = 'en' | 'fr';

const storageKey = 'waitwhat-language';

function isLanguage(value: string | null | undefined): value is Language {
  return value === 'en' || value === 'fr';
}

export function initializeLanguage() {
  const root = document.documentElement;
  const choices = document.querySelectorAll<HTMLButtonElement>('[data-language-choice]');

  const applyLanguage = (language: Language) => {
    root.lang = language;
    root.dataset.language = language;

    for (const choice of choices) {
      choice.setAttribute('aria-pressed', String(choice.dataset.languageChoice === language));
    }

    for (const element of document.querySelectorAll<HTMLElement>('[data-aria-en][data-aria-fr]')) {
      element.setAttribute('aria-label', language === 'fr' ? element.dataset.ariaFr! : element.dataset.ariaEn!);
    }
  };

  const changeLanguage = (language: Language, persist: boolean) => {
    if (persist) {
      try {
        window.localStorage.setItem(storageKey, language);
      } catch {
        // Language selection still applies for this page when storage is unavailable.
      }
    }

    if (root.dataset.language === language) return;

    applyLanguage(language);
    window.dispatchEvent(new CustomEvent('waitwhat:languagechange', { detail: language }));
  };

  applyLanguage(root.dataset.language === 'fr' ? 'fr' : 'en');

  for (const choice of choices) {
    choice.addEventListener('click', () => {
      const language = choice.dataset.languageChoice;
      if (isLanguage(language)) changeLanguage(language, true);
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey || !isLanguage(event.newValue)) return;
    changeLanguage(event.newValue, false);
  });
}
