package com.example.eventmgmt;

import org.springframework.transaction.annotation.*;

@Transactional(isolation=Isolation.READ_COMMITTED)
abstract class CrudService<T,Q,R> {
    private final BaseRepository<T> repository;
    private final String label;

    CrudService(BaseRepository<T> repository,String label){
        this.repository=repository;
        this.label=label;
    }

    abstract T newItem();
    abstract void apply(T item,Q request);
    abstract R response(T item);
    abstract void checkDelete(T item);

    protected static <E> E lock(BaseRepository<E> source,Integer id,String name){
        return source.lockById(id).orElseThrow(()->missing(name,id));
    }

    private static ResourceNotFoundException missing(String name,Integer id){
        return new ResourceNotFoundException(name+" "+id+" not found");
    }

    protected static void reject(boolean condition,String reason){
        if(condition) throw new BusinessRuleException(reason);
    }

    public R get(Integer id){
        return response(repository.findById(id).orElseThrow(()->missing(label,id)));
    }

    public R create(Q request){
        return save(newItem(),request);
    }

    public R update(Integer id,Q request){
        return save(lock(repository,id,label),request);
    }

    private R save(T item,Q request){
        apply(item,request);
        return response(repository.saveAndFlush(item));
    }

    public void delete(Integer id){
        T item=lock(repository,id,label);
        checkDelete(item);
        repository.delete(item);
    }
}
