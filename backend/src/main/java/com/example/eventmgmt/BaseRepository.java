package com.example.eventmgmt;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
interface BaseRepository<T> extends JpaRepository<T,Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from #{#entityName} x where id(x) = :id")
    Optional<T> lockById(Integer id);
}
