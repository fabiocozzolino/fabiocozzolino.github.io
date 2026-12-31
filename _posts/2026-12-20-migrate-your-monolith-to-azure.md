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

<figure class="architecture-diagram">
  <img src="/assets/img/monolith-to-azure-modular-monolith.svg" alt="Patient management modular monolith with six modules behind an API gateway, shared infrastructure, one database with separate schemas and a single deployment artifact." />
  <figcaption>A modular monolith keeps the module contracts explicit within one deployment.</figcaption>
</figure>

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

At the meetup we discussed several ways to migrate an application. If we want to extract capabilities from the monolith, I would first look at how to prepare it for that change. A modular monolith gives us a head start. Its boundaries make it easier to see what can move together and what dependencies need to be untangled.

In a codebase full of *spaghetti code*, those boundaries may be harder to find. Teams often make compromises to meet a deadline, and over time the shortcuts can become dependencies that are difficult to change. Refactoring around business capabilities can help us understand those dependencies before we move them across a network.

We could rebuild the entire application and switch over once it is ready. That can mean a long period of work before we can deploy the replacement to production. Another option is to migrate one capability at a time. This incremental approach fits Lean thinking when it helps us deliver in smaller batches, gather feedback and adjust the next step based on what we learn.

## The Strangler Fig pattern

With the *Strangler Fig* pattern, we gradually replace parts of the existing application while it continues to serve requests. A routing layer sits in front of the monolith. As each capability becomes ready in the new system, we route its requests there and leave the remaining traffic on the monolith.

<figure class="architecture-diagram">
  <img src="/assets/img/monolith-to-azure-strangler.svg" alt="Across six stages, new services replace parts of the monolith over time until the monolith is retired." />
  <figcaption>New services take over capabilities incrementally as the monolith shrinks.</figcaption>
</figure>

The first domain we choose matters. A small, low-impact capability can help the team validate the deployment, routing and monitoring approach with limited exposure. A frequently used capability may offer more immediate value if we can improve its latency or scale it independently. Before choosing it, I would look at request volumes, response times, failure rates and dependencies. High traffic alone tells us little about where the bottleneck lies.

Imagine a healthcare application that manages patients and prescriptions. We might consider *prescription creation* as the first capability to extract. If production measurements show that this workflow is slow under peak load, and we can define a clear boundary around it, independent scaling may be worth exploring. If it depends heavily on shared data or tightly coupled workflows, a smaller capability may be a better first step.

To introduce the routing layer, we could place an API gateway or reverse proxy in front of the existing endpoints. Initially it forwards requests to the monolith. Once the new prescription creation service is ready, we can route the relevant endpoint to it while other requests continue to reach the monolith. The gateway needs to preserve authentication and pass the context required for authorization. We also need to decide which system owns prescription writes and how existing records and downstream consumers will stay consistent.

Before switching traffic, we should verify the new path with tests and monitoring, including audit records and duplicate submissions. A staged rollout can limit exposure, but routing back to the monolith is safe only if it can handle the data already written by the new service. Once the old path is no longer needed, we can remove it and evaluate the next capability.

We should also watch the dependencies left behind. If the new service still needs a coordinated release of the monolith for every change, we may have created a distributed monolith. We now have network calls and more deployment work, while the teams still have to move together.

# Rethink your organization

Architecture and organization need to evolve together. I would start by looking at the deployment unit. What gets built, released and rolled back together today? If the whole application ships as one package and the teams share a release cadence, there may be no reason to split it into microservices. A modular monolith can preserve clear boundaries within that deployment.

<figure class="architecture-diagram">
  <img src="/assets/img/monolith-to-azure-deployment-cadence.svg" alt="Two teams share one monolith deployment and release cadence. A Prescription team and a Core team each own a separate service, with faster and slower release cadences respectively." />
  <figcaption>Teams can share a deployment unit or own independently released services. The marks show illustrative release frequencies over the same period.</figcaption>
</figure>

We should be careful about adopting microservices because they are fashionable or because we expect a general performance improvement. If performance is a concern, measure the bottleneck and check whether independent scaling would help. The deployment model gives us a practical way to assess whether a split would help teams deliver.

In the healthcare example, imagine a Prescription team and a Core team. If the Prescription team needs to release changes to prescription creation more often, we can consider giving it ownership of an independently deployable service. The Core team could own a service with a slower release cadence. First, we need to check whether their contracts and data dependencies actually allow separate releases. If every change still requires a coordinated deployment, we should revisit those boundaries.

This is connected to Conway’s law. The communication structure of an organization tends to be reflected in the systems it designs. The *Inverse Conway Maneuver* suggests looking at how teams communicate and adjusting those interactions to support the architecture we want. The useful question is how a change travels through the teams and the software today.

# Are microservices always the answer?

I would be careful here. Independent deployment and scaling can be valuable, but they come with costs. We have more services to operate, more contracts to maintain and more ways for a network failure to affect a request. We also need the people and tools to observe and support the system.

The same patient management system could also be deployed as separate services. Each service owns its data and can be released independently, while the gateway and message bus support communication between capabilities.

<figure class="architecture-diagram">
  <img src="/assets/img/monolith-to-azure-microservices.svg" alt="Patient management microservices with an API gateway, service discovery, observability, separate service databases, an asynchronous message bus and container orchestration." />
  <figcaption>Independent services introduce their own deployments, data ownership and operational dependencies.</figcaption>
</figure>

If we are starting with one small team, a modular monolith can be a very good choice. We can make the boundaries explicit, deliver features and learn from the domain. When a capability needs a different release cadence or scaling profile, we have a better basis for deciding whether to extract it.

## References

- [Global Azure Puglia 2026](https://azure-meetup-puglia.github.io/global-azure-puglia) — the event where we presented this topic.
- [Slides from the session](https://github.com/azure-meetup-puglia/eventi-meetup/blob/main/17-aprile-globalazure2026/Fabio_Cozzolino_Migrate%20your%20Monolith%20to%20Azure.pdf)
- [Lean thinking in software development — Lean Enterprise Institute](https://www.lean.org/the-lean-post/articles/starting-points-for-different-value-streams/)
- [Strangler Fig pattern — Azure Architecture Center](https://learn.microsoft.com/azure/architecture/patterns/strangler-fig)
- [Use domain analysis to model microservices](https://learn.microsoft.com/azure/architecture/microservices/model/domain-analysis)
- [Strangler Fig — Martin Fowler](https://martinfowler.com/bliki/StranglerFigApplication.html)
- *Strategic Monoliths and Microservices*, Vaughn Vernon
- *Team Topologies*, Matthew Skelton and Manuel Pais
- *Architecture for Flow*, Susanne Kaiser

Enjoy!

---

**About this post:** This article is based on the session Mauro de Palma and I delivered at Global Azure Puglia. I drafted the concepts and diagrams myself and used an AI assistant as an editor to polish the English text.
