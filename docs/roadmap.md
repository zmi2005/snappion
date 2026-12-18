# Snappion Development Roadmap

## Phase 0 - Project Foundation
- [x] Create repository structure
- [x] Add frontend prototype
- [x] Initialize NestJS backend
- [x] Add health check endpoint
- [x] Add initial unit tests
- [x] Configure GitHub Actions

## Phase 1 - Backend and Database
- [x] Design database schema
- [x] Configure PostgreSQL
- [x] Apply schema on API startup (`backend/db/schema.sql`)
- [x] Create user profiles, wallets and roles
- [x] Implement authentication
- [x] Add input validation
- [ ] Prisma ORM (the API uses `pg` directly)

## Phase 2 - Ride Management
- [x] Create trips
- [x] Create ride groups and join requests
- [x] Weekly readiness plans
- [ ] PostGIS route geometry

## Phase 3 - Smart Matching
- [x] Join requests reviewed by an admin
- [ ] Automatic passenger matching algorithm
- [ ] Gender preference
- [ ] Compatibility scoring beyond the credit score
- [ ] Cancellation penalty rules beyond the stored transaction types

## Phase 4 - Frontend Integration
- [x] Connect frontend to backend API
- [x] User dashboard
- [x] Wallet and share payment
- [x] Admin panel

## Phase 5 - Advanced Features
- [ ] Real-time notifications
- [ ] External payment gateway
- [ ] Maps and live location
- [ ] Production hardening

## Phase 6 - Testing and Deployment
- [x] Unit tests for health, fare split and login tokens
- [ ] Full integration tests against Postgres
- [ ] Production deployment
- [ ] Monitoring
