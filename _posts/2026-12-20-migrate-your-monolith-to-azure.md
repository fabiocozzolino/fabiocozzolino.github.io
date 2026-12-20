---
published: true
title: Migrate your Monolith to Azure… and beyond
date: 2026-12-20T12:00:00.000Z
author: fabiocozzolino
layout: post
permalink: /migrate-your-monolith-to-azure/
tags:
  - Azure
  - Architecture
  - Microservices
  - DDD
  - Cloud
---

Back in April, at [Global Azure Puglia in Bari](https://azure-meetup-puglia.github.io/global-azure-puglia), Mauro de Palma and I talked about moving a monolith to Azure. One question came up throughout the session, and I think it is worth going back to it. Once we have moved the application to the cloud, what do we do next?

We can put the application on a virtual machine, change a few configuration settings and be done with the first migration. Or we can take the opportunity to revisit its architecture. Before choosing, I would start with a simpler question. What do we actually need to change, and why?

# What is a monolith?

A monolithic application is deployed as a single unit. It can still have a well-organized internal structure, with separate modules and clear responsibilities. If we need more capacity, we can run more instances of the application, provided its state and dependencies allow it.

The problem I would look for first is the *Big Ball of Mud*. Imagine a UI that reads directly from the database in one place, calls the data access layer in another, and goes through the business logic somewhere else. Now imagine the data access layer knowing about the UI. Where does a change to the business rules stop? It is hard to tell.

A good starting point is to identify the business capabilities inside the application and give them clear boundaries. Domain-driven design (DDD) gives us a way to discuss these boundaries through *bounded contexts*. Each context has its own model and a language that the people working in it can share. We can start with a modular monolith and keep a single deployment while we learn where those boundaries belong.

# Why are we moving to the cloud?

The answer will influence the migration plan. Perhaps we need to move quickly away from our current infrastructure. Perhaps one part of the application needs to scale more often, or we want to release changes to it independently. Availability, operating costs and the skills of the team matter too.

There are a few ways to proceed:

- **Rehosting**, often called *lift and shift*, moves the application with few architectural changes. It can get us onto Azure quickly. We still have to operate the application and its infrastructure, and we may miss opportunities to reduce costs.
- **Replatforming** moves the application to a managed platform where possible. We might run the web application on Azure App Service while keeping most of its code and architecture.
- **Refactoring** changes parts of the application to take advantage of cloud services. For example, we could evaluate Azure Blob Storage for images currently kept on the file system, or Azure SQL Database for a compatible SQL Server workload. We need to check the application’s dependencies and the service limitations first.

Some applications are better left where they are for now. Others may be retired or replaced by an existing SaaS product. A migration plan should make room for those decisions too.

## We are on Azure. And now?

Suppose we move the application to a container. We can deploy it on Azure Container Apps and use managed services for its data and secrets. For example, we can evaluate Azure Database for PostgreSQL and use Azure Key Vault for secrets. Where the application and service support Microsoft Entra authentication, managed identities can help us avoid storing credentials in the code.

Putting the application in a container does not automatically make its modules independent. If we extract a second service and both services still depend on the same database schema, a change to that schema can force us to deploy them together.

This is where I would look at the dependencies again. Which data belongs to each capability? How will another service get the information it needs? A synchronous API may be appropriate when we need an immediate answer. Events can help when consumers can react later. Either way, we need to agree on the contract and plan for failures.

# Let the architecture evolve

One approach we discussed at the meetup is the *Strangler Fig* pattern. We introduce a routing layer in front of the existing application. As we implement a capability in the new system, we direct the relevant requests to it. The rest of the application continues to work as before.

<p>
  <img src="/assets/img/monolith-to-azure-strangler.svg" alt="Three stages of the Strangler Fig pattern: requests go to the monolith, then to either the monolith or a new service, and finally to the new services." />
</p>

For example, imagine an application with Customer, Order and Cart modules. We could start with the Cart capability if it has a clear boundary and a reason to change independently. We move its behavior and data ownership carefully, route its requests to the new service and check that the old path is no longer needed. Then we can decide whether the next module is worth extracting.

The important part is to keep the application useful during the migration. We also need to watch the dependencies left behind. If the new Cart service still needs a coordinated release of Order and Customer for every change, we may have created a distributed monolith. We now have network calls and more deployment work, while the teams still have to move together.

# Rethink your organization

There is another side to this discussion. How many teams work on the application? Do they release at the same pace? Can they make a change without waiting for another team?

During the talk we used the example of a Patient Team and a Core Team. If the Patient Team needs to release more frequently, we should understand what prevents it from doing so. A clear module boundary may be enough at first. If the teams really need independent deployments, we can consider extracting the relevant capability and giving the team ownership of it.

This is connected to Conway’s law. The communication structure of an organization tends to be reflected in the systems it designs. The *Inverse Conway Maneuver* suggests looking at how teams communicate and adjusting those interactions to support the architecture we want. The useful question is how a change travels through the teams and the software today.

# Are microservices always the answer?

I would be careful here. Independent deployment and scaling can be valuable, but they come with costs. We have more services to operate, more contracts to maintain and more ways for a network failure to affect a request. We also need the people and tools to observe and support the system.

If we are starting with one small team, a modular monolith can be a very good choice. We can make the boundaries explicit, deliver features and learn from the domain. When a capability needs a different release cadence or scaling profile, we have a better basis for deciding whether to extract it.

## References

- [Global Azure Puglia 2026](https://azure-meetup-puglia.github.io/global-azure-puglia) — the event where we presented this topic.
- [Slides from the session](https://github.com/azure-meetup-puglia/eventi-meetup/blob/main/17-aprile-globalazure2026/Fabio_Cozzolino_Migrate%20your%20Monolith%20to%20Azure.pdf)
- [Strangler Fig pattern — Azure Architecture Center](https://learn.microsoft.com/azure/architecture/patterns/strangler-fig)
- [Use domain analysis to model microservices](https://learn.microsoft.com/azure/architecture/microservices/model/domain-analysis)
- [Strangler Fig — Martin Fowler](https://martinfowler.com/bliki/StranglerFigApplication.html)
- *Strategic Monoliths and Microservices*, Vaughn Vernon
- *Team Topologies*, Matthew Skelton and Manuel Pais
- *Architecture for Flow*, Susanne Kaiser

Enjoy!
