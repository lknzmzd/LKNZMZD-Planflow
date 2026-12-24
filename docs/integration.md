# Planflow transfer protocol v1
Send a UTF-8 JSON file or copy its text into Ecosystem integrations. Example:

```json
{"version":1,"source":"workflow","activities":[{"externalId":"task-123","title":"Submit report","date":"2027-01-05","time":"09:00","duration":45,"type":"deadline","priority":"high","notes":"Review first"}]}
```
Sources: workflow, career, learnflow, ownit, notehub, jarvis. Required: externalId, title, date. Optional: time (local HH:mm), duration (minutes), type, priority, notes. Maximum 500 activities and 1 MB file. Stable external IDs are required for deduplication. Import is create-only; updates and deletions are not propagated. Source names are labels, not authentication. No credentials or automatic network transfers. Producer applications must implement export separately.
