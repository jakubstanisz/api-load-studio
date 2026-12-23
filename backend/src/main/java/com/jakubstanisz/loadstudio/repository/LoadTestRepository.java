package com.jakubstanisz.loadstudio.repository;

import com.jakubstanisz.loadstudio.domain.LoadTest;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoadTestRepository extends JpaRepository<LoadTest, UUID> {
}
