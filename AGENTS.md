# Project: Workout Tracker (Mobile App)

## Project Description
We are building a native iOS mobile application for advanced strength training tracking. The app is tailored for training focused on building explosive power, maximizing vertical jump, and maintaining core stability.

Main exercises and modules the app focuses on:
- Compound and Olympic lifts: Power Cleans, Back Squats, Romanian Deadlifts (RDL).
- Core stability exercises: Stuart McGill's Protocol (Curl-up, Side Plank, Bird Dog).

## Tech Stack
- **Framework:** React Native
- **Environment:** Expo (SDK 54)
- **Navigation:** Expo Router (File-based routing)
- **State and Memory Management:** React Hooks (`useState`, `useEffect`), and eventually custom hooks for local storage communication (`AsyncStorage`, and a local database in the future).

## Architecture & Coding Guidelines (Rules for the Agent)
When asked to generate or modify code, strictly adhere to the following rules:
1. **Expo Router:** Remember that we are using modern file-based navigation (the `app` folder). Do not generate code for the legacy `React Navigation`.
2. **Clean Code:** Always separate business logic (e.g., saving data, calculations) from the UI. Aim to create small, reusable components (e.g., a separate `ExerciseCard` component).
3. **Modern React:** Use only Functional Components and standard Hooks.
4. **No Hallucinating:** Do not make things up if you don't know the answer. If you are unsure about a library specification or how to implement an algorithm, say so directly. Do not invent non-existent API methods.
5. **iOS Context:** The app targets the Apple ecosystem (App Store), so the UI/UX design should align with iOS standards (e.g., smooth animations, proper margins, clean typography).

## Current Status
The application currently has a basic skeleton.