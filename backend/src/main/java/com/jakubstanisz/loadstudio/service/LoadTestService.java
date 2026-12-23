package com.jakubstanisz.loadstudio.service;

import com.jakubstanisz.loadstudio.domain.LoadProfile;
import com.jakubstanisz.loadstudio.domain.LoadTest;
import com.jakubstanisz.loadstudio.dto.LoadTestRequest;
import com.jakubstanisz.loadstudio.dto.LoadTestResponse;
import com.jakubstanisz.loadstudio.dto.PageResponse;
import com.jakubstanisz.loadstudio.repository.LoadTestRepository;
import java.time.Clock;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LoadTestService {

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt", "id");

    private final LoadTestRepository loadTestRepository;
    private final LoadProfileValidator loadProfileValidator;
    private final Clock clock;

    public LoadTestResponse create(LoadTestRequest request) {
        LoadProfile profile = validProfile(request);
        LoadTest loadTest = new LoadTest(request.name().strip(), profile, clock.instant());
        return LoadTestResponse.from(loadTestRepository.save(loadTest));
    }

    @Transactional(readOnly = true)
    public PageResponse<LoadTestResponse> list(int page, int size) {
        return PageResponse.from(
                loadTestRepository.findAll(PageRequest.of(page, size, NEWEST_FIRST)), LoadTestResponse::from);
    }

    @Transactional(readOnly = true)
    public LoadTestResponse get(UUID id) {
        return LoadTestResponse.from(find(id));
    }

    @Transactional
    public LoadTestResponse update(UUID id, LoadTestRequest request) {
        LoadTest loadTest = find(id);
        loadTest.update(request.name().strip(), validProfile(request), clock.instant());
        return LoadTestResponse.from(loadTest);
    }

    @Transactional
    public void delete(UUID id) {
        loadTestRepository.delete(find(id));
    }

    private LoadProfile validProfile(LoadTestRequest request) {
        LoadProfile profile = request.toProfile();
        loadProfileValidator.validate(profile);
        return profile;
    }

    private LoadTest find(UUID id) {
        return loadTestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Load test", id));
    }
}
