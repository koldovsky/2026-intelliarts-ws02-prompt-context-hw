# Чек-ліст верифікації AI-результатів (WS2)

Використовуйте для Task D. Кожен шар — окремий крок; не пропускайте «бо виглядає нормально».

## 1. Static checks

- [ ] `yarn test` (або targeted pattern) — без помилок
- [ ] Typecheck / build для змінених пакетів
- [ ] ESLint на змінених файлах

## 2. Automated tests

- [ ] Нові/оновлені тести покривають заявлену поведінку
- [ ] Немає тестів, що завжди проходять (empty assertions, skipped без причини)

## 3. AI adversarial review

Промпт для агента:

```
Review the changes in this PR. Find at least 3 concrete problems:
wrong API usage, missing edge cases, security issues, test gaps, or spec mismatches.
Cite file:line for each finding. If fewer than 3 real issues exist, explain why.
```

- [ ] Запущено adversarial review
- [ ] Знайдені проблеми задокументовані в `docs/verification-report.md`

## 4. Human review (calibrated)

| Task sensitivity | Human pass |
|------------------|------------|
| Docs / tests only | Quick scan 5 min |
| User-facing UI | Full read changed components |
| Auth / data / security | Mandatory detailed review |

- [ ] Ручний прохід за рівнем чутливості задачі
- [ ] Spec / thin proposal відповідає реалізації

## 5. Record outcome

У `docs/verification-report.md` зафіксуйте:

- Який шар спіймав першу реальну помилку
- Що пропустило «звичайне» рев'ю
- Чи варто додати правило/skill після інциденту
