package com.jakubstanisz.loadstudio.repository;

import com.jakubstanisz.loadstudio.domain.RunStatus;
import com.jakubstanisz.loadstudio.domain.TestRun;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TestRunRepository extends JpaRepository<TestRun, UUID>, JpaSpecificationExecutor<TestRun> {

    List<TestRun> findByStatus(RunStatus status);
}
