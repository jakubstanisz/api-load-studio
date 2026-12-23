package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.config.LoadStudioProperties;
import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.LoadTest;
import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.dto.PageResponse;
import com.jakubstanisz.loadstudio.dto.RunDetailsResponse;
import com.jakubstanisz.loadstudio.dto.RunFilter;
import com.jakubstanisz.loadstudio.dto.RunResponse;
import com.jakubstanisz.loadstudio.dto.RunSortField;
import com.jakubstanisz.loadstudio.engine.RunSpec;
import com.jakubstanisz.loadstudio.repository.LoadTestRepository;
import com.jakubstanisz.loadstudio.repository.RunSampleRepository;
import com.jakubstanisz.loadstudio.repository.TestRunRepository;
import com.jakubstanisz.loadstudio.repository.TestRunSpecifications;
import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RunService {

    private final LoadTestRepository loadTestRepository;
    private final TestRunRepository testRunRepository;
    private final RunSampleRepository runSampleRepository;
    private final RunExecutionService runExecutionService;
    private final LoadProfileValidator loadProfileValidator;
    private final SensitiveHeaderMasker sensitiveHeaderMasker;
    private final LoadStudioProperties properties;
    private final Clock clock;

    public RunResponse start(UUID loadTestId) {
        LoadTest loadTest = loadTestRepository.findById(loadTestId)
                .orElseThrow(() -> new ResourceNotFoundException("Load test", loadTestId));
        LoadProfile profile = loadTest.getProfile();
        loadProfileValidator.validate(profile);
        return runExecutionService.start(toSpec(profile), () -> createRun(loadTest));
    }

    public void cancel(UUID runId) {
        if (!runExecutionService.cancel(runId)) {
            requireRun(runId);
            throw new ConflictException("Run %s is not active".formatted(runId));
        }
    }

    public RunDetailsResponse getDetails(UUID runId) {
        return runExecutionService.findLiveDetails(runId).orElseGet(() -> loadDetails(runId));
    }

    public RunResponse getFinished(UUID runId) {
        return RunResponse.from(requireFinishedRun(runId));
    }

    public RunDetailsResponse getFinishedDetails(UUID runId) {
        return new RunDetailsResponse(getFinished(runId), runSampleRepository.findByRunId(runId));
    }

    public PageResponse<RunResponse> list(
            RunFilter filter, RunSortField sortField, Sort.Direction direction, int page, int size) {
        Sort sort = Sort.by(new Sort.Order(direction, sortField.getProperty()).nullsLast(), Sort.Order.desc("id"));
        Page<TestRun> runs = testRunRepository.findAll(
                TestRunSpecifications.matching(filter), PageRequest.of(page, size, sort));
        return PageResponse.from(runs, run -> runExecutionService.withLiveTotals(RunResponse.from(run)));
    }

    public void delete(UUID runId) {
        testRunRepository.delete(requireFinishedRun(runId));
    }

    private RunDetailsResponse loadDetails(UUID runId) {
        return new RunDetailsResponse(RunResponse.from(requireRun(runId)), runSampleRepository.findByRunId(runId));
    }

    private TestRun requireFinishedRun(UUID runId) {
        TestRun run = requireRun(runId);
        if (!run.getStatus().isFinished()) {
            throw new ConflictException("Run %s is still active".formatted(runId));
        }
        return run;
    }

    private TestRun requireRun(UUID runId) {
        return testRunRepository.findById(runId).orElseThrow(() -> new ResourceNotFoundException("Run", runId));
    }

    private RunResponse createRun(LoadTest loadTest) {
        LoadProfile maskedProfile = sensitiveHeaderMasker.mask(loadTest.getProfile());
        TestRun run = new TestRun(loadTest.getId(), loadTest.getName(), maskedProfile, clock.instant());
        return RunResponse.from(testRunRepository.save(run));
    }

    private RunSpec toSpec(LoadProfile profile) {
        int timeLimitSeconds = profile.durationSeconds() == null
                ? properties.limits().maxDurationSeconds()
                : profile.durationSeconds();
        return new RunSpec(
                URI.create(profile.targetUrl()),
                profile.httpMethod().name(),
                profile.headers(),
                profile.body(),
                profile.concurrency(),
                Duration.ofSeconds(timeLimitSeconds),
                profile.totalRequests(),
                Duration.ofMillis(profile.requestTimeoutMs()));
    }
}
