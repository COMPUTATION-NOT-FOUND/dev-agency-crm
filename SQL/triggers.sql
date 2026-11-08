-- Trigger to update last_interaction on new proposal
CREATE OR REPLACE TRIGGER trg_update_interaction_on_proposal
AFTER INSERT ON proposals
FOR EACH ROW
DECLARE
    v_current_interaction TIMESTAMP;
BEGIN
    SELECT last_interaction INTO v_current_interaction
    FROM clients
    WHERE client_id = :new.client_id;

    IF v_current_interaction IS NULL OR :new.created_at > v_current_interaction THEN
        UPDATE clients
        SET last_interaction = :new.created_at
        WHERE client_id = :new.client_id;
    END IF;
END;
/

-- Trigger to update last_interaction on new meeting invitation
CREATE OR REPLACE TRIGGER trg_update_interaction_on_meeting
AFTER INSERT ON meeting_participants
FOR EACH ROW
DECLARE
    v_user_role VARCHAR2(20);
    v_meeting_date TIMESTAMP;
    v_client_id NUMBER;
    v_current_interaction TIMESTAMP;
BEGIN
    -- Check if the participant is a client
    SELECT role INTO v_user_role
    FROM users
    WHERE user_id = :new.user_id;

    IF v_user_role = 'client' THEN
        -- Get the scheduled date of the meeting
        SELECT scheduled_start_date INTO v_meeting_date
        FROM meetings
        WHERE meeting_id = :new.meeting_id;

        -- Get the client_id associated with the user
        SELECT client_id, last_interaction INTO v_client_id, v_current_interaction
        FROM clients
        WHERE user_id = :new.user_id;
        
        -- Update the last_interaction timestamp if the new meeting is later
        IF v_current_interaction IS NULL OR v_meeting_date > v_current_interaction THEN
            UPDATE clients
            SET last_interaction = v_meeting_date
            WHERE client_id = v_client_id;
        END IF;
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        NULL; -- Ignore if user or client not found
END;
/

-- Trigger to set initial last_interaction on client creation
CREATE OR REPLACE TRIGGER trg_client_init_interaction
BEFORE INSERT ON clients
FOR EACH ROW
BEGIN
    IF :NEW.last_interaction IS NULL THEN
        :NEW.last_interaction := CURRENT_TIMESTAMP;
    END IF;
END;
/
-- ---------------------------------------------------------------------------
-- Project lifecycle audit trail.
-- These three triggers write one row to project_events for every step a
-- project goes through, whichever procedure (or person in SQL*Plus) made it.
-- ---------------------------------------------------------------------------

-- Proposal sent, approved, rejected, completed, or handed to a PM.
CREATE OR REPLACE TRIGGER trg_proposal_events
AFTER INSERT OR UPDATE OF status, pm_user_id ON proposals
FOR EACH ROW
DECLARE
    v_pm_name users.name%TYPE;
BEGIN
    IF :NEW.status IS NOT NULL AND (INSERTING OR NVL(:OLD.status, '-') <> :NEW.status) THEN
        IF :NEW.status = 'submitted' THEN
            INSERT INTO project_events (proposal_id, event_type, detail)
            VALUES (:NEW.proposal_id, 'submitted', 'Proposal sent: ' || :NEW.title);
        ELSIF :NEW.status = 'in_progress' THEN
            INSERT INTO project_events (proposal_id, event_type, detail)
            VALUES (:NEW.proposal_id, 'approved', 'Approved by an admin');
        ELSIF :NEW.status = 'rejected' THEN
            INSERT INTO project_events (proposal_id, event_type, detail)
            VALUES (:NEW.proposal_id, 'rejected', 'Rejected by an admin');
        ELSIF :NEW.status = 'completed' THEN
            INSERT INTO project_events (proposal_id, event_type, detail)
            VALUES (:NEW.proposal_id, 'completed', 'Project marked complete');
        END IF;
    END IF;

    IF :NEW.pm_user_id IS NOT NULL AND (INSERTING OR NVL(:OLD.pm_user_id, -1) <> :NEW.pm_user_id) THEN
        BEGIN
            SELECT name INTO v_pm_name FROM users WHERE user_id = :NEW.pm_user_id;
        EXCEPTION
            WHEN NO_DATA_FOUND THEN v_pm_name := 'user ' || :NEW.pm_user_id;
        END;
        INSERT INTO project_events (proposal_id, event_type, detail)
        VALUES (:NEW.proposal_id, 'pm_assigned', v_pm_name || ' is the project manager');
    END IF;
END;
/

-- A milestone starts, or a milestone or task is finished.
CREATE OR REPLACE TRIGGER trg_task_events
AFTER UPDATE OF status ON tasks
FOR EACH ROW
WHEN (NEW.status <> OLD.status)
BEGIN
    IF :NEW.status = 'done' THEN
        INSERT INTO project_events (proposal_id, event_type, detail)
        VALUES (:NEW.proposal_id, 'task_done',
                CASE WHEN :NEW.parent_task_id IS NULL THEN 'Milestone done: ' ELSE 'Task done: ' END || :NEW.title);
    ELSIF :NEW.status = 'in_progress' AND :OLD.status = 'todo' AND :NEW.parent_task_id IS NULL THEN
        INSERT INTO project_events (proposal_id, event_type, detail)
        VALUES (:NEW.proposal_id, 'task_started', 'Milestone started: ' || :NEW.title);
    END IF;
END;
/

-- An invoice is raised, goes overdue, or is paid.
CREATE OR REPLACE TRIGGER trg_invoice_events
AFTER INSERT OR UPDATE OF status ON invoices
FOR EACH ROW
WHEN (NEW.proposal_id IS NOT NULL)
BEGIN
    IF INSERTING THEN
        INSERT INTO project_events (proposal_id, event_type, detail)
        VALUES (:NEW.proposal_id, 'invoiced',
                'Invoice #' || :NEW.invoice_id || ' raised for $' || TO_CHAR(:NEW.amount, 'FM999,999,990')
                || ', due ' || TO_CHAR(:NEW.due_date, 'DD Mon YYYY'));
    ELSIF :NEW.status <> :OLD.status AND :NEW.status IN ('overdue', 'paid') THEN
        INSERT INTO project_events (proposal_id, event_type, detail)
        VALUES (:NEW.proposal_id, :NEW.status,
                CASE :NEW.status
                    WHEN 'paid' THEN 'Invoice #' || :NEW.invoice_id || ' paid'
                    ELSE 'Invoice #' || :NEW.invoice_id || ' is overdue'
                END);
    END IF;
END;
/
