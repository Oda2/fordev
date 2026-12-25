import { writable } from 'svelte/store';

// Language store
export const lang = writable<'en' | 'pt-BR' | 'es'>('pt-BR');

// Theme store (light/dark)
export const theme = writable<'light' | 'dark'>('dark');

// Initialize from localStorage
if (typeof window !== 'undefined') {
  const savedTheme = localStorage.getItem('theme') as 'light' | 'dark';
  const savedLang = localStorage.getItem('developer-tools-lang') as 'en' | 'pt-BR' | 'es';
  
  if (savedTheme) theme.set(savedTheme);
  if (savedLang) lang.set(savedLang);
}