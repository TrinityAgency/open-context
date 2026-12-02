# Questionnaire: filling hotel.context.json

Ask these with the owner, on site or on a call, in this order: it is the file's order, so each answer lands in the
next key. Write down facts the house stands behind. Never a price, a "from" rate or availability: the booking engine
shows those, live. Every text is asked in every language the site will serve.

## Languages (`languages`)

1. Which languages will the website serve, and which one is the default? (BCP 47 tags: `en`, `de`, `pt-BR`.)

## The house (`hotel`)

2. The house's name, as guests should read it.
3. What kind of house is it: hotel, guesthouse, bed and breakfast, hostel, resort, apartment hotel or holiday let?
4. Does it hold an official star category? Which one? (Only an official category; leave it out otherwise.)
5. Does the law where the house stands ask it to show a registration or licence number? Its label and the number.
6. How many rooms or units does it have in total?
7. The address: street, postal code, town, region if it is part of the address, and country.
8. The time zone the house runs on.
9. The currency guests pay in (for links and reports, never for a price on the site).
10. The contact: an email address, a phone number, a WhatsApp number if guests may write there.
11. Does the house have a website address already?

## Rooms (`rooms`)

For each kind of room:

12. Its name, one line that sums it up, and a description of a few sentences.
13. How many rooms of this kind are there?
14. Its size, in square metres or square feet.
15. How many adults and children may sleep in it, and how many guests at most?
16. Its beds: which kind (single, double, queen, king, twin, sofa bed, bunk, cot) and how many of each.
17. What does it have: shower or bath, desk, balcony, kitchen, wifi?
18. Is it accessible? If so, which features: step-free route, door width, roll-in shower, grab rails, visual alarms.
19. What does it look out on?

## Policies (`policies`)

20. Check-in from when, and until when? Check-out until when? (`HH:MM`, 24 hours.)
21. How do guests cancel, and until when?
22. Children: welcome at every age? Cots?
23. Pets: allowed, which, where?
24. Smoking: where, if anywhere?
25. How do guests pay: which methods? (Names of methods only: the house never asks for card numbers by mail or chat.)
26. Is a deposit or a prepayment asked? How, in words?
27. Which meal plans does the house offer: room only, breakfast, half board, full board, all inclusive?
28. Any other house rule guests must know: quiet hours, visitors, parties?

## Facilities (`facilities`)

29. What does the house offer beyond the rooms (breakfast room, restaurant, bar, pool, spa, parking, garden), with a
    short description each?
30. Their opening hours, and whether each is accessible.

## Questions guests ask (`faq`)

31. The questions the front desk answered most often last season (five at least, twenty is better), each with the
    answer the front desk gives.
32. For each, the words a guest would use when asking it, in each language.

## Booking (`booking`)

33. Does the house use a booking engine? Its address for the house.
34. Can a link open one room type directly? How is that address built, and what is each room type's code there?
35. Can a link carry dates and guests (a search address)? Its parameter names for arrival, departure, adults,
    children and room, the date format it expects, and any fixed parameter it needs (a house number, a language).

Without an engine, leave `booking` empty: the site turns "Book" into "Enquire" and sends guests to the contact page.

## For the agents (optional: `tone`, `channels`, `systems`, `handover`)

A house that only wants a website stops here.

36. How does the house speak to guests: formal, informal, by first name? Its style in a sentence, and the words it
    never uses.
37. Where do guests write (WhatsApp, the website, email, phone), and who answers each: an agent, a person or both?
38. Which systems run the house (property management, channel manager, booking engine, payment, till, messaging,
    website, reviews): the product's name, whether it has an interface other software may use, and for the till
    whether it is a certified fiscal device.
39. Who takes over when an agent cannot answer: the name of the desk or role, the channel, and the hours.

## Before it goes live

- The check passes: `loadHotelContext` throws nothing, and every warning about an amount is resolved.
- The owner has read the finished file and confirmed it.
