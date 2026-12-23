package com.jakubstanisz.loadstudio.repository;

import com.jakubstanisz.loadstudio.domain.TestRun;
import com.jakubstanisz.loadstudio.dto.RunFilter;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import lombok.experimental.UtilityClass;
import org.springframework.data.jpa.domain.Specification;

@UtilityClass
public class TestRunSpecifications {

    private static final char ESCAPE = '\\';

    public static Specification<TestRun> matching(RunFilter filter) {
        return (run, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter.status() != null) {
                predicates.add(builder.equal(run.get("status"), filter.status()));
            }
            if (filter.loadTestId() != null) {
                predicates.add(builder.equal(run.get("loadTestId"), filter.loadTestId()));
            }
            if (filter.search() != null && !filter.search().isBlank()) {
                String pattern = toContainsPattern(filter.search());
                predicates.add(builder.or(
                        builder.like(builder.lower(run.get("name")), pattern, ESCAPE),
                        builder.like(builder.lower(run.get("profile").get("targetUrl")), pattern, ESCAPE)));
            }
            if (filter.from() != null) {
                predicates.add(builder.greaterThanOrEqualTo(run.get("startedAt"), filter.from()));
            }
            if (filter.to() != null) {
                predicates.add(builder.lessThan(run.get("startedAt"), filter.to()));
            }
            return builder.and(predicates);
        };
    }

    private static String toContainsPattern(String search) {
        String escaped = search.strip().toLowerCase(Locale.ROOT).replaceAll("([\\\\%_])", "\\\\$1");
        return "%" + escaped + "%";
    }
}
