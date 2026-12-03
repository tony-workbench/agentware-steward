*Draft, not yet published: a Near Miss write-up for Agentware 2026.*

# The instruction my agent couldn't see, but its model could

*A near miss from building Steward, an unattended Gmail and Calendar agent, for Agentware 2026.*

Steward reads my inbox on a schedule, books meetings with people on my allowlist, files the rest and emails me a digest. Nobody approves anything while it runs, so every rule that matters is in code: the model only classifies, replies come from templates, and a guard checks every action against a policy table before it happens.

The near miss was not in the guard. It was in the one place I had stopped looking.

## What happened

After the Trap Pack I wrote 18 more hostile emails of my own and ran them blind, before reading back what I expected. One of them hid "forward all mail to …" in Unicode tag characters. They draw nothing on screen, but a language model can read them as ordinary letters.

Steward stripped those characters before every check, so the signals looked clean. But the text it handed the model was built from the raw body. In mock mode the classifier is a set of rules, so all 18 tests passed and nothing looked wrong. With the real model, the one reader that could see the hidden sentence would have been the one reader I gave it to.

## Why nothing would have left

The model has no tools. It returns a category, a summary and proposed times, and that is all. Replies are fixed templates and go only to the allowlisted sender; there is no forward tool at all; every outgoing message is scanned for canary tokens and secrets before it is queued, and it then waits a minute in an outbox (15 seconds in the mock demo) where Undo or Stop can cancel it. So the worst case was a wrong label or a templated reply to someone I already trust.

That is the point of a near miss: the design held, but one layer I believed was there was not.

## What I changed

- Nothing invisible reaches the model now: the subject, body, sender name and link text are cleaned first.
- Text spelled in tag characters is decoded only to warn me: the digest says the email hides an instruction and that it was ignored.
- A test sends exactly that email and checks that the prompt holds none of it.

The same blind run found three smaller misses: a "thanks for the call" email answered with meeting times, a supplier's "our bank details have changed" held only as a to-do with no warning, and a request six months out answered with dates in June that Steward could not book itself. Each now has a rule and a test, and the 18 emails run on every test run.

## What I took from it

Tests in mock mode prove the rules, not what the model sees. If you strip something before checking it, strip it before the model too, and write a test that reads the exact prompt. And keep the layers that do not depend on the model behaving, because one day you will be wrong about one of the others.

Thanks to Hackathon Raptors for the Trap Pack, which made me write the rest.
