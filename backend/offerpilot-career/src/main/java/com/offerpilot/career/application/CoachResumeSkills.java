package com.offerpilot.career.application;

import java.util.List;
import java.util.function.Predicate;

/** Optional application port; returns only skill names, never contact details or raw resume text. */
public interface CoachResumeSkills {
    record Snapshot(boolean available, List<String> skills, String sourceId, Predicate<String> experienceMatcher) {
        public Snapshot(boolean available, List<String> skills) { this(available, skills, null, skill -> false); }
        public Snapshot(boolean available, List<String> skills, String sourceId) { this(available, skills, sourceId, skill -> false); }
        public boolean mentionsInExperience(String skill) {
            return experienceMatcher != null && experienceMatcher.test(skill);
        }
    }
    Snapshot read(String owner, String resumeId, String versionId);
}
