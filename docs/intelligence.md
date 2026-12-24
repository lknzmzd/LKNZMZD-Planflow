# Planning command protocol v1
Example: `{"version":1,"action":"propose_schedule","date":"2027-01-05","start":540,"end":1080}`.
Actions: briefing, propose_schedule. Start/end are minutes since local midnight. Commands are pasted into the planning assistant and return JSON locally; they never modify activities. Applying a proposal requires explicit UI confirmation. No external API or authentication is provided. Briefing includes activity details; treat output as private. Workload is estimated from activity durations, not measured working time.
