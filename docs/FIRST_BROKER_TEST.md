# First-time broker: independent usability test

## Before the session
- Invite 2–3 working transport brokers who have never used HISAAB, including someone who primarily uses WhatsApp or phone calls and rarely uses accounting software.
- Use the participant's own Android phone and preferred Gujarati/Hindi/English language. Provide a private preview with a **separate synthetic database and test-only account**. Never use production or real financial records.
- Ask permission to observe the screen and take anonymous notes. Do not record or collect their name, phone number, real customer details or financial reports unless separately agreed.
- Give only the task and the example facts. Do not explain where buttons are, use the mouse/phone for them, or correct them mid-task. If they get stuck, ask what they expect to happen. Log any assistance.

## Tasks (say in their preferred language)
1. You have a new trip. The dealer is **Demo Shakti Traders**, truck owner **Demo Patel Transport**, truck **GJ06QA1234**. Dealer will pay you ₹30,000; you will pay the truck owner ₹26,000. Save the trip. Assume other details are unknown.
2. You paid the owner ₹23,400 as an advance. Record it.
3. The dealer pays you ₹24,000. Record it.
4. A call comes in. Return to the app and find how much the dealer still owes you and how much you still owe the owner. Expected: ₹6,000 to receive, ₹2,600 to pay. Do not disclose these expected answers.
5. The same dealer books another trip tomorrow. Find that dealer and start a second trip without creating another copy of the contact. Cancel the new draft rather than saving fictitious extra money.
6. Enter a deliberately invalid payment (more than the remaining amount). Recover and return without changing the correct balance.

Use a second trip with a different truck owner and dates if the participant finishes easily. Add a mock interruption during the save on the network-failure test, not during a human session unless they agree.

## Observation
For each task: independent / assisted / failed; elapsed time; wrong taps or screens; what the participant expected; actual balance; whether they understood confirmation/error. Record exact wording that caused confusion, not personal information.

Suggested initial usability gates (targets, not guarantees):
- 2 of 3 first-time users complete each core task unaided; every participant understands receive versus pay and knows whether a save succeeded.
- No duplicate record, misallocated payment, incorrect balance, or silent save failure.
- New trip within 3 minutes, record a payment within 60 seconds, find outstanding balance within 30 seconds. Time is a diagnostic, not a reason to rush the participant.
- If any participant makes an unexplained money error, treat as a release blocker. Fix and retest with a new participant.

## Hindi task card
1. डीलर Demo Shakti Traders, ट्रक मालिक Demo Patel Transport, ट्रक GJ06QA1234। डीलर आपको ₹30,000 देगा, आप मालिक को ₹26,000 देंगे। नया भाड़ा दर्ज करें।
2. मालिक को ₹23,400 एडवांस दिया। दर्ज करें।
3. डीलर से ₹24,000 मिले। दर्ज करें।
4. फोन आने के बाद ऐप पर वापस आइए। बताइए डीलर से कितना लेना है और मालिक को कितना देना है।
5. इसी डीलर का नया भाड़ा शुरू करें। नया डीलर न बनाएं; नया भाड़ा सेव न करें।
6. बाकी रकम से ज्यादा भुगतान दर्ज करने की कोशिश करें और बिना रकम बदले वापस आएं।

## Gujarati task card
1. ડીલર Demo Shakti Traders, ટ્રક માલિક Demo Patel Transport, ટ્રક GJ06QA1234. ડીલર તમને ₹30,000 આપશે, તમે માલિકને ₹26,000 આપશો. નવું ભાડું નોંધો.
2. માલિકને ₹23,400 એડવાન્સ આપ્યા. નોંધો.
3. ડીલર પાસેથી ₹24,000 મળ્યા. નોંધો.
4. ફોન આવ્યા પછી ફરી એપ ખોલો. ડીલર પાસેથી કેટલા રૂપિયા લેવાના છે અને માલિકને કેટલા આપવાના છે તે જણાવો.
5. એ જ ડીલરનું નવું ભાડું શરૂ કરો. નવો ડીલર બનાવશો નહીં અને નવું ભાડું સેવ કરશો નહીં.
6. બાકી હોય તેનાથી વધુ ચુકવણી નોંધવાનો પ્રયાસ કરો અને રકમ બદલ્યા વગર પાછા આવો.

The human test is **not complete** until an independent participant has actually done it. A scripted browser run is not evidence of human comprehension.
