package com.jakubstanisz.loadstudio.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@Table(name = "load_tests")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LoadTest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Embedded
    private LoadProfile profile;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    public LoadTest(String name, LoadProfile profile, Instant createdAt) {
        this.name = name;
        this.profile = profile;
        this.createdAt = createdAt;
        this.updatedAt = createdAt;
    }

    public void update(String name, LoadProfile profile, Instant updatedAt) {
        this.name = name;
        this.profile = profile;
        this.updatedAt = updatedAt;
    }
}
